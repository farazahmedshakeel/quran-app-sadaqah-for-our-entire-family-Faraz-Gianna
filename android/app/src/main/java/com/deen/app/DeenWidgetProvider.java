package com.deen.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;

/** Auto slideshow widget. Moves to the next card every 15 minutes. */
public class DeenWidgetProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            DeenWidgetRenderer.renderFor(context, appWidgetManager, appWidgetId, true);
        }
        DeenWidgetRenderer.scheduleRotation(context);
    }

    @Override
    public void onEnabled(Context context) {
        DeenWidgetRenderer.scheduleRotation(context);
    }

    @Override
    public void onDisabled(Context context) {
        DeenWidgetRenderer.cancelRotation(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent != null ? intent.getAction() : null;
        if (DeenWidgetRenderer.ACTION_NEXT_AUTO.equals(action)) {
            int appWidgetId = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
            DeenWidgetRenderer.advanceOne(context, true, appWidgetId);
            return;
        }
        if (Intent.ACTION_BOOT_COMPLETED.equals(action)) {
            DeenWidgetRenderer.updateAll(context, true);
            DeenWidgetRenderer.scheduleRotation(context);
            return;
        }
        super.onReceive(context, intent);
    }

    public static void updateAll(Context context) {
        DeenWidgetRenderer.updateAll(context, true);
    }
}
