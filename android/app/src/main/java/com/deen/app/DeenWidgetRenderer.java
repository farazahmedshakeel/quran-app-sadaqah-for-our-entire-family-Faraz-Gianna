package com.deen.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.SystemClock;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Calendar;
import java.util.List;

final class DeenWidgetRenderer {
    static final String PREFS = "deen_widget";
    static final String KEY_PAYLOAD = "payload";
    static final String ACTION_NEXT_AUTO = "com.deen.app.widget.NEXT_AUTO";
    static final String ACTION_NEXT_MANUAL = "com.deen.app.widget.NEXT_MANUAL";
    private static final long ROTATE_MS = 15L * 60L * 1000L;
    private static final int ALARM_REQUEST = 4201;
    private static final String KEY_INDEX_PREFIX = "index_widget_";
    private static final String KEY_TEMPLATE_PREFIX = "template_widget_";
    private static final String KEY_PENDING_TEMPLATE_PREFIX = "pending_template_";
    private static final String KEY_TEMPLATE_COUNTER = "template_assign_counter";
    private static final String[] TEMPLATE_IDS = {
        "emerald", "nightstars", "mosquenight", "emeraldarch", "midnight", "cream", "pearlarch",
        "sand", "amberdusk", "rose", "ocean", "royalviolet", "blackgold"
    };

    private static final int[] TIME_NAME_IDS = {
        R.id.widget_time_name_1, R.id.widget_time_name_2, R.id.widget_time_name_3,
        R.id.widget_time_name_4, R.id.widget_time_name_5
    };
    private static final int[] TIME_VALUE_IDS = {
        R.id.widget_time_time_1, R.id.widget_time_time_2, R.id.widget_time_time_3,
        R.id.widget_time_time_4, R.id.widget_time_time_5
    };
    private static final int[] SCHEDULE_CELL_IDS = {
        R.id.widget_cell_1, R.id.widget_cell_2, R.id.widget_cell_3,
        R.id.widget_cell_4, R.id.widget_cell_5
    };
    private static final int[] SCHEDULE_NAME_IDS = {
        R.id.widget_cell_name_1, R.id.widget_cell_name_2, R.id.widget_cell_name_3,
        R.id.widget_cell_name_4, R.id.widget_cell_name_5
    };
    private static final int[] SCHEDULE_TIME_IDS = {
        R.id.widget_cell_time_1, R.id.widget_cell_time_2, R.id.widget_cell_time_3,
        R.id.widget_cell_time_4, R.id.widget_cell_time_5
    };
    private static final int[] SCHEDULE_ROWS = {
        R.id.widget_schedule_row_1, R.id.widget_schedule_row_2, R.id.widget_schedule_row_3
    };

    private DeenWidgetRenderer() {}

    private static String indexKey(int appWidgetId, boolean auto) {
        return KEY_INDEX_PREFIX + appWidgetId + (auto ? "_auto" : "_manual");
    }

    private static String templateKey(int appWidgetId) {
        return KEY_TEMPLATE_PREFIX + appWidgetId;
    }

    private static boolean isKnownTemplate(String id) {
        if (id == null) return false;
        for (String candidate : TEMPLATE_IDS) {
            if (candidate.equals(id)) return true;
        }
        return false;
    }

    static void setPendingTemplate(Context context, boolean auto, String templateId) {
        if (context == null || !isKnownTemplate(templateId)) return;
        context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(KEY_PENDING_TEMPLATE_PREFIX + (auto ? "auto" : "manual"), templateId)
            .apply();
    }

    private static String resolveTemplate(SharedPreferences prefs, int appWidgetId, boolean auto) {
        String key = templateKey(appWidgetId);
        String saved = prefs.getString(key, null);
        if (isKnownTemplate(saved)) return saved;
        String pendingKey = KEY_PENDING_TEMPLATE_PREFIX + (auto ? "auto" : "manual");
        String pending = prefs.getString(pendingKey, null);
        String chosen;
        if (isKnownTemplate(pending)) {
            chosen = pending;
            prefs.edit().remove(pendingKey).apply();
        } else {
            int counter = prefs.getInt(KEY_TEMPLATE_COUNTER, 0);
            chosen = TEMPLATE_IDS[Math.abs(counter) % TEMPLATE_IDS.length];
            prefs.edit().putInt(KEY_TEMPLATE_COUNTER, counter + 1).apply();
        }
        prefs.edit().putString(key, chosen).apply();
        return chosen;
    }

    private static final class Template {
        final int bg;
        final int pill;
        final int accent;
        final int title;
        final int sub;
        final int divider;
        final int muted;

        Template(int bg, int pill, int accent, int title, int sub, int divider, int muted) {
            this.bg = bg;
            this.pill = pill;
            this.accent = accent;
            this.title = title;
            this.sub = sub;
            this.divider = divider;
            this.muted = muted;
        }
    }

    private static Template templateFor(String id) {
        String key = id == null ? "emerald" : id;
        switch (key) {
            case "cream":
                return new Template(R.drawable.deen_widget_bg_cream, R.drawable.deen_widget_pill_cream,
                    0xFF8A6224, 0xFF15261F, 0xFF4E5E56, 0xFFE5DBC8, 0xFF8C9791);
            case "midnight":
                return new Template(R.drawable.deen_widget_bg_midnight, R.drawable.deen_widget_pill_midnight,
                    0xFFD9B96A, 0xFFF2F5FA, 0xFFB3C2D6, 0xFF27405F, 0xFF7E93AD);
            case "sand":
                return new Template(R.drawable.deen_widget_bg_sand, R.drawable.deen_widget_pill_sand,
                    0xFFE0B87A, 0xFFFBF3E6, 0xFFD9C4AC, 0xFF5A4330, 0xFFB39B82);
            case "rose":
                return new Template(R.drawable.deen_widget_bg_rose, R.drawable.deen_widget_pill_rose,
                    0xFFE2A987, 0xFFFCF1F3, 0xFFE3C8CF, 0xFF5A2A3A, 0xFFC59EA9);
            case "ocean":
                return new Template(R.drawable.deen_widget_bg_ocean, R.drawable.deen_widget_pill_ocean,
                    0xFFE1C27F, 0xFFF0F8FA, 0xFFBED6DC, 0xFF1E4A57, 0xFF93B5BE);
            case "nightstars":
                return new Template(R.drawable.deen_widget_bg_night_stars, R.drawable.deen_widget_pill,
                    0xFFE8C27A, 0xFFF8F1E3, 0xFFB8CEC4, 0xFF1F473B, 0xFF8FAEA0);
            case "mosquenight":
                return new Template(R.drawable.deen_widget_bg_mosque_night, R.drawable.deen_widget_pill_midnight,
                    0xFFE3C07A, 0xFFF3F6FB, 0xFFB7C6DB, 0xFF1C3152, 0xFF8297B3);
            case "emeraldarch":
                return new Template(R.drawable.deen_widget_bg_emerald_arch, R.drawable.deen_widget_pill,
                    0xFFE5C283, 0xFFF7F1E4, 0xFFC2D4CB, 0xFF275849, 0xFF86A99C);
            case "pearlarch":
                return new Template(R.drawable.deen_widget_bg_pearl_arch, R.drawable.deen_widget_pill_cream,
                    0xFF1B6B57, 0xFF14251E, 0xFF52625A, 0xFFDCD2BF, 0xFF7E8B84);
            case "amberdusk":
                return new Template(R.drawable.deen_widget_bg_amber_dusk, R.drawable.deen_widget_pill_sand,
                    0xFFF0C37D, 0xFFFFF5E6, 0xFFE0C7A9, 0xFF5A3A20, 0xFFB89B7C);
            case "royalviolet":
                return new Template(R.drawable.deen_widget_bg_royal_violet, R.drawable.deen_widget_pill_royal_violet,
                    0xFFE4C17C, 0xFFF7F2FB, 0xFFCABCE0, 0xFF3A2A55, 0xFF9C8CB8);
            case "blackgold":
                return new Template(R.drawable.deen_widget_bg_black_gold, R.drawable.deen_widget_pill_black_gold,
                    0xFFE2BC7C, 0xFFFAF4E8, 0xFFC4BCAA, 0xFF2C2820, 0xFF8F8777);
            default:
                return new Template(R.drawable.deen_widget_bg, R.drawable.deen_widget_pill,
                    0xFFE2BC7C, 0xFFF6EFE2, 0xFFBFD1C9, 0xFF2A5A4B, 0xFF7FA79A);
        }
    }

    static void updateAll(Context context, boolean auto) {
        Class<?> provider = auto ? DeenWidgetProvider.class : DeenWidgetStaticProvider.class;
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, provider));
        for (int appWidgetId : ids) {
            render(context, manager, appWidgetId, auto);
        }
    }

    static void advanceOne(Context context, boolean auto, int appWidgetId) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (appWidgetId == AppWidgetManager.INVALID_APPWIDGET_ID) {
            advanceAll(context, auto);
            return;
        }
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        String key = indexKey(appWidgetId, auto);
        int index = prefs.getInt(key, 0) + 1;
        if (index > 1000000) index = index % 1000;
        prefs.edit().putInt(key, index).apply();
        render(context, manager, appWidgetId, auto);
    }

    static void advanceAll(Context context, boolean auto) {
        Class<?> provider = auto ? DeenWidgetProvider.class : DeenWidgetStaticProvider.class;
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, provider));
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
        for (int appWidgetId : ids) {
            String key = indexKey(appWidgetId, auto);
            int index = prefs.getInt(key, 0) + 1;
            if (index > 1000000) index = index % 1000;
            prefs.edit().putInt(key, index).apply();
            render(context, manager, appWidgetId, auto);
        }
    }

    static void scheduleRotation(Context context) {
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;
        Intent intent = new Intent(context, DeenWidgetProvider.class);
        intent.setAction(ACTION_NEXT_AUTO);
        PendingIntent pendingIntent = PendingIntent.getBroadcast(
            context,
            ALARM_REQUEST,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        alarmManager.setInexactRepeating(
            AlarmManager.ELAPSED_REALTIME,
            SystemClock.elapsedRealtime() + ROTATE_MS,
            ROTATE_MS,
            pendingIntent
        );
    }

    static void cancelRotation(Context context) {
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;
        Intent intent = new Intent(context, DeenWidgetProvider.class);
        intent.setAction(ACTION_NEXT_AUTO);
        PendingIntent pendingIntent = PendingIntent.getBroadcast(
            context,
            ALARM_REQUEST,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        alarmManager.cancel(pendingIntent);
    }

    static void renderFor(Context context, AppWidgetManager manager, int appWidgetId, boolean auto) {
        render(context, manager, appWidgetId, auto);
    }

    private static void render(Context context, AppWidgetManager manager, int appWidgetId, boolean auto) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.deen_widget);
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);

        JSONObject data = null;
        try {
            String raw = prefs.getString(KEY_PAYLOAD, "");
            if (!raw.isEmpty()) data = new JSONObject(raw);
        } catch (Exception ignored) {
            data = null;
        }

        String chosenTemplate = resolveTemplate(prefs, appWidgetId, auto);
        Template template = templateFor(chosenTemplate);
        applyTemplate(views, template);

        JSONArray adhkar = data != null ? data.optJSONArray("adhkar") : null;
        if (adhkar == null || adhkar.length() == 0) {
            adhkar = loadFallbackAdhkar(context);
        }

        boolean hasTimes = data != null && data.optJSONArray("day") != null && data.optJSONArray("day").length() > 0;
        boolean hasEvent = data != null && data.optJSONObject("event") != null;
        boolean hasPrayers = data != null && data.optJSONArray("prayers") != null && data.optJSONArray("prayers").length() > 0;
        boolean hasHijri = data != null && !data.optString("hijri", "").isEmpty();
        JSONObject upcoming = firstUpcoming(data);

        List<String> slides = new ArrayList<>();
        slides.add("next");
        slides.add("dhikr");
        if (hasTimes) slides.add("times");
        if (hasPrayers) slides.add("log");
        if (hasHijri) slides.add("hijri");
        if (hasEvent) slides.add("event");

        String widgetIndexKey = indexKey(appWidgetId, auto);
        int index = prefs.getInt(widgetIndexKey, 0);
        if (index < 0) index = 0;
        int slideNumber = index % slides.size();
        String slide = slides.get(slideNumber);

        views.setTextViewText(R.id.widget_index, (slideNumber + 1) + " / " + slides.size());
        views.setViewVisibility(R.id.widget_arabic, View.GONE);
        views.setViewVisibility(R.id.widget_times, View.GONE);
        views.setViewVisibility(R.id.widget_schedule, View.GONE);
        views.setViewVisibility(R.id.widget_title, View.VISIBLE);
        views.setViewVisibility(R.id.widget_sub, View.VISIBLE);
        views.setViewVisibility(R.id.widget_next, View.VISIBLE);

        if ("dhikr".equals(slide)) {
            renderDhikr(views, adhkar, index, slides.size());
        } else if ("times".equals(slide)) {
            renderTimes(views, data);
        } else if ("log".equals(slide)) {
            renderPrayerLog(views, data, template);
        } else if ("hijri".equals(slide)) {
            renderHijri(views, data);
        } else if ("event".equals(slide)) {
            renderEvent(views, data);
        } else if (upcoming != null) {
            renderNextPrayer(views, upcoming, data);
        } else {
            renderSetup(views, "next");
        }

        int requestBase = appWidgetId * 100;
        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setData(Uri.parse("deen://widget/open/" + appWidgetId));
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPending = PendingIntent.getActivity(
            context,
            requestBase + 1,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, openPending);

        Intent nextIntent = new Intent(context, auto ? DeenWidgetProvider.class : DeenWidgetStaticProvider.class);
        nextIntent.setAction(auto ? ACTION_NEXT_AUTO : ACTION_NEXT_MANUAL);
        nextIntent.setData(Uri.parse("deen://widget/next/" + (auto ? "auto" : "manual") + "/" + appWidgetId));
        nextIntent.putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, appWidgetId);
        PendingIntent nextPending = PendingIntent.getBroadcast(
            context,
            requestBase + 2,
            nextIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_next, nextPending);

        manager.updateAppWidget(appWidgetId, views);
    }

    private static void applyTemplate(RemoteViews views, Template t) {
        views.setInt(R.id.widget_root, "setBackgroundResource", t.bg);
        views.setInt(R.id.widget_next, "setBackgroundResource", t.pill);
        views.setInt(R.id.widget_logo, "setColorFilter", t.accent);
        views.setInt(R.id.widget_divider, "setBackgroundColor", t.divider);
        views.setTextColor(R.id.widget_label, t.accent);
        views.setTextColor(R.id.widget_index, t.muted);
        views.setTextColor(R.id.widget_title, t.title);
        views.setTextColor(R.id.widget_sub, t.sub);
        views.setTextColor(R.id.widget_arabic, t.title);
        views.setTextColor(R.id.widget_open, t.muted);
        views.setTextColor(R.id.widget_next, t.accent);
        for (int i = 0; i < TIME_NAME_IDS.length; i++) {
            views.setTextColor(TIME_NAME_IDS[i], t.title);
            views.setTextColor(TIME_VALUE_IDS[i], t.accent);
        }
        views.setInt(R.id.widget_times_hero, "setBackgroundResource", t.pill);
        views.setTextColor(R.id.widget_hero_kicker, t.accent);
        views.setTextColor(R.id.widget_hero_name, t.title);
        views.setTextColor(R.id.widget_hero_time, t.accent);
        for (int i = 0; i < SCHEDULE_NAME_IDS.length; i++) {
            views.setTextColor(SCHEDULE_NAME_IDS[i], t.sub);
            views.setTextColor(SCHEDULE_TIME_IDS[i], t.accent);
        }
    }

    private static void renderDhikr(RemoteViews views, JSONArray adhkar, int index, int slideCount) {
        views.setTextViewText(R.id.widget_label, "ADHKAR");
        if (adhkar == null || adhkar.length() == 0) {
            views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 16f);
            views.setTextViewText(R.id.widget_title, "Open Deen to read adhkar.");
            views.setViewVisibility(R.id.widget_sub, View.GONE);
            return;
        }
        int pick = Math.abs(index / Math.max(1, slideCount)) % adhkar.length();
        JSONObject item = adhkar.optJSONObject(pick);
        if (item == null) {
            views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 16f);
            views.setTextViewText(R.id.widget_title, "Open Deen to read adhkar.");
            views.setViewVisibility(R.id.widget_sub, View.GONE);
            return;
        }
        String arabic = item.optString("ar", "");
        String translation = item.optString("tr", "");
        String transliteration = item.optString("tl", "");
        if (arabic.isEmpty()) {
            views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 15f);
            views.setTextViewText(R.id.widget_title, translation.isEmpty() ? "Open Deen to read adhkar." : translation);
            views.setViewVisibility(R.id.widget_sub, View.GONE);
            return;
        }
        views.setViewVisibility(R.id.widget_arabic, View.VISIBLE);
        views.setTextViewTextSize(R.id.widget_arabic, TypedValue.COMPLEX_UNIT_SP, arabic.length() > 140 ? 17f : 20f);
        views.setTextViewText(R.id.widget_arabic, arabic);
        views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 13f);
        views.setTextViewText(R.id.widget_title, translation);
        if (transliteration.isEmpty()) {
            views.setViewVisibility(R.id.widget_sub, View.GONE);
        } else {
            views.setTextViewTextSize(R.id.widget_sub, TypedValue.COMPLEX_UNIT_SP, 11f);
            views.setTextViewText(R.id.widget_sub, transliteration);
        }
    }

    private static void renderNextPrayer(RemoteViews views, JSONObject upcoming, JSONObject data) {
        views.setTextViewText(R.id.widget_label, "NEXT PRAYER");
        String name = upcoming.optString("name", "Prayer");
        String time = upcoming.optString("time", "");
        long at = upcoming.optLong("at", 0L);
        long diff = at - System.currentTimeMillis();
        String countdown = "";
        if (diff > 0) {
            long minutes = Math.max(1L, diff / 60000L);
            long hours = minutes / 60L;
            long rest = minutes % 60L;
            countdown = hours > 0 ? "in " + hours + " h " + rest + " min" : "in " + rest + " min";
        }
        boolean tomorrow = upcoming.optBoolean("tomorrow", false);
        StringBuilder subline = new StringBuilder();
        if (!time.isEmpty()) subline.append(time);
        if (tomorrow) {
            if (subline.length() > 0) subline.append(" · ");
            subline.append("tomorrow");
        }
        if (!countdown.isEmpty()) {
            if (subline.length() > 0) subline.append(" · ");
            subline.append(countdown);
        }
        JSONArray prayers = data != null ? data.optJSONArray("prayers") : null;
        if (prayers != null && prayers.length() > 0) {
            int logged = 0;
            for (int i = 0; i < prayers.length(); i++) {
                JSONObject item = prayers.optJSONObject(i);
                if (item == null) continue;
                String status = item.optString("status", "");
                if ("On time".equals(status) || "In congregation".equals(status) || "Made up".equals(status)) logged += 1;
            }
            if (subline.length() > 0) subline.append(" · ");
            subline.append(logged).append("/").append(prayers.length()).append(" logged today");
        }
        views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 24f);
        views.setTextViewText(R.id.widget_title, name);
        views.setTextViewTextSize(R.id.widget_sub, TypedValue.COMPLEX_UNIT_SP, 12f);
        views.setTextViewText(R.id.widget_sub, subline.toString());
    }

    private static void renderTimes(RemoteViews views, JSONObject data) {
        views.setTextViewText(R.id.widget_label, "TODAY'S PRAYERS");
        views.setViewVisibility(R.id.widget_title, View.GONE);
        views.setViewVisibility(R.id.widget_sub, View.GONE);
        views.setViewVisibility(R.id.widget_times, View.GONE);
        views.setViewVisibility(R.id.widget_schedule, View.VISIBLE);
        views.setViewVisibility(R.id.widget_times_hero, View.GONE);
        for (int i = 0; i < SCHEDULE_CELL_IDS.length; i++) {
            views.setTextViewText(SCHEDULE_NAME_IDS[i], "");
            views.setTextViewText(SCHEDULE_TIME_IDS[i], "");
            views.setViewVisibility(SCHEDULE_CELL_IDS[i], View.GONE);
        }
        for (int row : SCHEDULE_ROWS) views.setViewVisibility(row, View.GONE);

        JSONArray day = data != null ? data.optJSONArray("day") : null;
        if (day == null || day.length() == 0) return;

        // The next prayer still to enter today becomes the focused row above a two-column grid.
        String nextName = "";
        JSONArray upcoming = data.optJSONArray("upcoming");
        long now = System.currentTimeMillis();
        if (upcoming != null) {
            for (int i = 0; i < upcoming.length(); i++) {
                JSONObject item = upcoming.optJSONObject(i);
                if (item == null) continue;
                if (item.optBoolean("tomorrow", false)) continue;
                if (item.optLong("at", 0L) <= now) continue;
                nextName = item.optString("name", "");
                break;
            }
        }

        int heroIndex = -1;
        if (!nextName.isEmpty()) {
            for (int i = 0; i < day.length(); i++) {
                JSONObject item = day.optJSONObject(i);
                if (item != null && nextName.equals(item.optString("name", ""))) {
                    heroIndex = i;
                    break;
                }
            }
        }

        if (heroIndex >= 0) {
            JSONObject hero = day.optJSONObject(heroIndex);
            views.setViewVisibility(R.id.widget_times_hero, View.VISIBLE);
            views.setTextViewText(R.id.widget_hero_kicker, "UP NEXT");
            views.setTextViewText(R.id.widget_hero_name, hero != null ? hero.optString("name", "") : "");
            views.setTextViewText(R.id.widget_hero_time, hero != null ? hero.optString("time", "") : "");
        }

        int cell = 0;
        for (int i = 0; i < day.length() && cell < SCHEDULE_CELL_IDS.length; i++) {
            if (i == heroIndex) continue;
            JSONObject item = day.optJSONObject(i);
            if (item == null) continue;
            views.setTextViewText(SCHEDULE_NAME_IDS[cell], item.optString("name", ""));
            views.setTextViewText(SCHEDULE_TIME_IDS[cell], item.optString("time", ""));
            views.setViewVisibility(SCHEDULE_CELL_IDS[cell], View.VISIBLE);
            cell += 1;
        }

        if (cell > 0) views.setViewVisibility(SCHEDULE_ROWS[0], View.VISIBLE);
        if (cell > 2) views.setViewVisibility(SCHEDULE_ROWS[1], View.VISIBLE);
        if (cell > 4) views.setViewVisibility(SCHEDULE_ROWS[2], View.VISIBLE);
    }

    private static void renderPrayerLog(RemoteViews views, JSONObject data, Template t) {
        views.setTextViewText(R.id.widget_label, "TODAY'S PRAYER LOG");
        views.setViewVisibility(R.id.widget_title, View.GONE);
        views.setViewVisibility(R.id.widget_sub, View.GONE);
        views.setViewVisibility(R.id.widget_schedule, View.GONE);
        views.setViewVisibility(R.id.widget_times, View.VISIBLE);
        JSONArray prayers = data != null ? data.optJSONArray("prayers") : null;
        String[] fallback = {"Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"};
        for (int i = 0; i < TIME_NAME_IDS.length; i++) {
            JSONObject item = prayers != null && i < prayers.length() ? prayers.optJSONObject(i) : null;
            String name = item != null ? item.optString("name", fallback[i]) : fallback[i];
            String status = item != null ? item.optString("status", "Not logged") : "Not logged";
            views.setTextViewText(TIME_NAME_IDS[i], name);
            views.setTextViewText(TIME_VALUE_IDS[i], status);
            int color = "Missed".equals(status) ? t.title : ("Not logged".equals(status) ? t.muted : t.accent);
            views.setTextColor(TIME_VALUE_IDS[i], color);
        }
    }

    private static void renderHijri(RemoteViews views, JSONObject data) {
        views.setTextViewText(R.id.widget_label, "HIJRI DATE");
        views.setViewVisibility(R.id.widget_times, View.GONE);
        String hijri = data != null ? data.optString("hijri", "") : "";
        if (hijri.isEmpty()) {
            renderSetup(views, "hijri");
            return;
        }
        views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 20f);
        views.setTextViewText(R.id.widget_title, hijri);
        views.setTextViewTextSize(R.id.widget_sub, TypedValue.COMPLEX_UNIT_SP, 12f);
        StringBuilder sub = new StringBuilder();
        JSONObject quran = data.optJSONObject("quran");
        if (quran != null) {
            int today = quran.optInt("today", 0);
            int goal = quran.optInt("goal", 0);
            if (goal > 0) {
                sub.append("Quran today ").append(today).append(" of ").append(goal).append(" ayahs");
            }
            String lastRead = quran.optString("lastRead", "");
            if (!lastRead.isEmpty()) {
                if (sub.length() > 0) sub.append(" · ");
                sub.append("Last read: ").append(lastRead);
            }
        }
        int review = data.optInt("review", 0);
        if (review > 0) {
            if (sub.length() > 0) sub.append(" · ");
            sub.append(review).append(review == 1 ? " prayer needs review" : " prayers need review");
        }
        views.setTextViewText(R.id.widget_sub, sub.length() > 0 ? sub.toString() : "Open Deen to read the Quran and log your prayers.");
    }

    private static void renderEvent(RemoteViews views, JSONObject data) {
        views.setTextViewText(R.id.widget_label, "COMING UP");
        JSONObject event = data != null ? data.optJSONObject("event") : null;
        if (event == null) {
            renderSetup(views, "event");
            return;
        }
        String title = event.optString("title", "");
        String desc = event.optString("desc", "");
        String date = event.optString("date", "");
        String when = daysLabel(date);
        views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 20f);
        views.setTextViewText(R.id.widget_title, title);
        views.setTextViewTextSize(R.id.widget_sub, TypedValue.COMPLEX_UNIT_SP, 12f);
        String sub = desc;
        if (!when.isEmpty()) sub = when + (sub.isEmpty() ? "" : " · " + sub);
        views.setTextViewText(R.id.widget_sub, sub);
    }

    private static void renderSetup(RemoteViews views, String slide) {
        views.setTextViewText(R.id.widget_label, "event".equals(slide) ? "COMING UP" : ("hijri".equals(slide) ? "HIJRI DATE" : "NEXT PRAYER"));
        views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 16f);
        views.setTextViewText(R.id.widget_title, "Open Deen to set your location and prayer times.");
        views.setViewVisibility(R.id.widget_sub, View.GONE);
    }

    private static JSONObject firstUpcoming(JSONObject data) {
        if (data == null) return null;
        long now = System.currentTimeMillis();
        JSONArray upcoming = data.optJSONArray("upcoming");
        if (upcoming != null) {
            for (int i = 0; i < upcoming.length(); i++) {
                JSONObject item = upcoming.optJSONObject(i);
                if (item != null && item.optLong("at", 0L) > now) return item;
            }
        }
        return null;
    }

    private static String daysLabel(String dateKey) {
        if (dateKey == null || dateKey.length() < 10) return "";
        try {
            String[] parts = dateKey.split("-");
            Calendar target = Calendar.getInstance();
            target.set(Calendar.HOUR_OF_DAY, 0);
            target.set(Calendar.MINUTE, 0);
            target.set(Calendar.SECOND, 0);
            target.set(Calendar.MILLISECOND, 0);
            target.set(Integer.parseInt(parts[0]), Integer.parseInt(parts[1]) - 1, Integer.parseInt(parts[2]));
            Calendar today = Calendar.getInstance();
            today.set(Calendar.HOUR_OF_DAY, 0);
            today.set(Calendar.MINUTE, 0);
            today.set(Calendar.SECOND, 0);
            today.set(Calendar.MILLISECOND, 0);
            long days = Math.round((target.getTimeInMillis() - today.getTimeInMillis()) / 86400000.0);
            if (days <= 0) return "Today";
            if (days == 1) return "Tomorrow";
            return "In " + days + " days";
        } catch (Exception ignored) {
            return "";
        }
    }

    private static JSONArray loadFallbackAdhkar(Context context) {
        try (InputStream stream = context.getResources().openRawResource(R.raw.deen_widget_adhkar);
             BufferedReader reader = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
            StringBuilder builder = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) builder.append(line);
            return new JSONArray(builder.toString());
        } catch (Exception ignored) {
            return new JSONArray();
        }
    }
}
