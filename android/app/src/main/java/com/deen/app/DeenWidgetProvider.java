package com.deen.app;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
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
import java.util.Locale;
import java.util.Random;

public class DeenWidgetProvider extends AppWidgetProvider {
    public static final String PREFS = "deen_widget";
    public static final String KEY_PAYLOAD = "payload";
    public static final String KEY_INDEX = "index";
    public static final String ACTION_NEXT = "com.deen.app.widget.NEXT";
    private static final long ROTATE_MS = 15L * 60L * 1000L;
    private static final int ALARM_REQUEST = 4201;
    private static final int NEXT_REQUEST = 4202;
    private static final int OPEN_REQUEST = 4203;

    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            render(context, appWidgetManager, appWidgetId);
        }
        scheduleRotation(context);
    }

    @Override
    public void onEnabled(Context context) {
        scheduleRotation(context);
    }

    @Override
    public void onDisabled(Context context) {
        cancelRotation(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent != null ? intent.getAction() : null;
        if (ACTION_NEXT.equals(action)) {
            SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);
            int index = prefs.getInt(KEY_INDEX, 0) + 1;
            if (index > 1000000) index = index % 1000;
            prefs.edit().putInt(KEY_INDEX, index).apply();
            updateAll(context);
            scheduleRotation(context);
            return;
        }
        if (Intent.ACTION_BOOT_COMPLETED.equals(action)) {
            updateAll(context);
            scheduleRotation(context);
            return;
        }
        super.onReceive(context, intent);
    }

    public static void updateAll(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, DeenWidgetProvider.class));
        for (int appWidgetId : ids) {
            render(context, manager, appWidgetId);
        }
    }

    private static void scheduleRotation(Context context) {
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;
        Intent intent = new Intent(context, DeenWidgetProvider.class);
        intent.setAction(ACTION_NEXT);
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

    private static void cancelRotation(Context context) {
        AlarmManager alarmManager = (AlarmManager) context.getSystemService(Context.ALARM_SERVICE);
        if (alarmManager == null) return;
        Intent intent = new Intent(context, DeenWidgetProvider.class);
        intent.setAction(ACTION_NEXT);
        PendingIntent pendingIntent = PendingIntent.getBroadcast(
            context,
            ALARM_REQUEST,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        alarmManager.cancel(pendingIntent);
    }

    private static void render(Context context, AppWidgetManager manager, int appWidgetId) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.deen_widget);
        SharedPreferences prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE);

        JSONObject data = null;
        try {
            String raw = prefs.getString(KEY_PAYLOAD, "");
            if (!raw.isEmpty()) data = new JSONObject(raw);
        } catch (Exception ignored) {
            data = null;
        }

        JSONArray adhkar = data != null ? data.optJSONArray("adhkar") : null;
        if (adhkar == null || adhkar.length() == 0) {
            adhkar = loadFallbackAdhkar(context);
        }

        boolean hasTimes = data != null && data.optJSONArray("day") != null && data.optJSONArray("day").length() > 0;
        boolean hasEvent = data != null && data.optJSONObject("event") != null;
        boolean hasNext = firstUpcoming(data) != null;

        List<String> slides = new ArrayList<>();
        slides.add("next");
        slides.add("dhikr");
        if (hasTimes) slides.add("times");
        if (hasEvent) slides.add("event");

        int index = prefs.getInt(KEY_INDEX, 0);
        if (index < 0) index = 0;
        String slide = slides.get(index % slides.size());

        views.setViewVisibility(R.id.widget_arabic, View.GONE);
        views.setViewVisibility(R.id.widget_title, View.VISIBLE);
        views.setViewVisibility(R.id.widget_sub, View.VISIBLE);
        views.setViewVisibility(R.id.widget_next, View.VISIBLE);

        if ("dhikr".equals(slide)) {
            renderDhikr(views, adhkar);
        } else if ("times".equals(slide)) {
            renderTimes(views, data);
        } else if ("event".equals(slide)) {
            renderEvent(views, data);
        } else if (hasNext) {
            renderNextPrayer(views, firstUpcoming(data));
        } else {
            renderSetup(views, "next");
        }

        Intent openIntent = new Intent(context, MainActivity.class);
        openIntent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent openPending = PendingIntent.getActivity(
            context,
            OPEN_REQUEST,
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_root, openPending);

        Intent nextIntent = new Intent(context, DeenWidgetProvider.class);
        nextIntent.setAction(ACTION_NEXT);
        PendingIntent nextPending = PendingIntent.getBroadcast(
            context,
            NEXT_REQUEST,
            nextIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );
        views.setOnClickPendingIntent(R.id.widget_next, nextPending);

        manager.updateAppWidget(appWidgetId, views);
    }

    private static void renderDhikr(RemoteViews views, JSONArray adhkar) {
        views.setTextViewText(R.id.widget_label, "DEEN · RANDOM DHIKR");
        if (adhkar == null || adhkar.length() == 0) {
            views.setTextViewText(R.id.widget_title, "Open Deen to read adhkar.");
            views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 16f);
            views.setViewVisibility(R.id.widget_sub, View.GONE);
            return;
        }
        int index = new Random().nextInt(adhkar.length());
        JSONObject item = adhkar.optJSONObject(index);
        if (item == null) {
            views.setTextViewText(R.id.widget_title, "Open Deen to read adhkar.");
            views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 16f);
            views.setViewVisibility(R.id.widget_sub, View.GONE);
            return;
        }
        String arabic = item.optString("ar", "");
        String translation = item.optString("tr", "");
        String transliteration = item.optString("tl", "");
        if (arabic.isEmpty()) {
            views.setTextViewText(R.id.widget_title, translation.isEmpty() ? "Open Deen to read adhkar." : translation);
            views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 15f);
            views.setViewVisibility(R.id.widget_sub, View.GONE);
            return;
        }
        views.setViewVisibility(R.id.widget_arabic, View.VISIBLE);
        views.setTextViewTextSize(R.id.widget_arabic, TypedValue.COMPLEX_UNIT_SP, arabic.length() > 140 ? 18f : 21f);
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

    private static void renderNextPrayer(RemoteViews views, JSONObject upcoming) {
        views.setTextViewText(R.id.widget_label, "DEEN · NEXT PRAYER");
        String name = upcoming.optString("name", "Prayer");
        String time = upcoming.optString("time", "");
        long at = upcoming.optLong("at", 0L);
        long diff = at - System.currentTimeMillis();
        String countdown = "";
        if (diff > 0) {
            long minutes = Math.max(1L, diff / 60000L);
            long hours = minutes / 60L;
            long rest = minutes % 60L;
            if (hours > 0) {
                countdown = " · in " + hours + " h " + rest + " min";
            } else {
                countdown = " · in " + rest + " min";
            }
        }
        boolean tomorrow = upcoming.optBoolean("tomorrow", false);
        String subline = time + (tomorrow ? " tomorrow" : "") + countdown;
        views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 27f);
        views.setTextViewText(R.id.widget_title, name);
        views.setTextViewTextSize(R.id.widget_sub, TypedValue.COMPLEX_UNIT_SP, 13f);
        views.setTextViewText(R.id.widget_sub, subline);
    }

    private static void renderTimes(RemoteViews views, JSONObject data) {
        views.setTextViewText(R.id.widget_label, "DEEN · TODAY'S PRAYERS");
        JSONArray day = data != null ? data.optJSONArray("day") : null;
        StringBuilder builder = new StringBuilder();
        if (day != null) {
            for (int i = 0; i < day.length(); i++) {
                JSONObject item = day.optJSONObject(i);
                if (item == null) continue;
                if (builder.length() > 0) builder.append("\n");
                builder.append(item.optString("name", "")).append("  ").append(item.optString("time", ""));
            }
        }
        views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 15f);
        views.setTextViewText(R.id.widget_title, builder.length() > 0 ? builder.toString() : "Open Deen to set your location.");
        views.setViewVisibility(R.id.widget_sub, View.GONE);
    }

    private static void renderEvent(RemoteViews views, JSONObject data) {
        views.setTextViewText(R.id.widget_label, "DEEN · COMING UP");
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
        views.setTextViewTextSize(R.id.widget_sub, TypedValue.COMPLEX_UNIT_SP, 13f);
        String sub = desc;
        if (!when.isEmpty()) sub = when + (sub.isEmpty() ? "" : " · " + sub);
        views.setTextViewText(R.id.widget_sub, sub);
    }

    private static void renderSetup(RemoteViews views, String slide) {
        if ("event".equals(slide)) {
            views.setTextViewText(R.id.widget_label, "DEEN · COMING UP");
        } else {
            views.setTextViewText(R.id.widget_label, "DEEN · NEXT PRAYER");
        }
        views.setTextViewTextSize(R.id.widget_title, TypedValue.COMPLEX_UNIT_SP, 18f);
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
