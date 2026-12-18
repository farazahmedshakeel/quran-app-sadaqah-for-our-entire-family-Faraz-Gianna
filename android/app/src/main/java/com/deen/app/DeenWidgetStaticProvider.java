package com.deen.app;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;

/** Manual widget. Stays on the same card until the user taps Next. */
public class DeenWidgetStaticProvider extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager appWidgetManager, int[] appWidgetIds) {
        for (int appWidgetId : appWidgetIds) {
            DeenWidgetRenderer.renderFor(context, appWidgetManager, appWidgetId, false);
        }
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        String action = intent != null ? intent.getAction() : null;
        if (DeenWidgetRenderer.ACTION_NEXT_MANUAL.equals(action)) {
            int appWidgetId = intent.getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, AppWidgetManager.INVALID_APPWIDGET_ID);
            DeenWidgetRenderer.advanceOne(context, false, appWidgetId);
            return;
        }
        if (Intent.ACTION_BOOT_COMPLETED.equals(action)) {
            DeenWidgetRenderer.updateAll(context, false);
            return;
        }
        super.onReceive(context, intent);
    }

    public static void updateAll(Context context) {
        DeenWidgetRenderer.updateAll(context, false);
    }
}
