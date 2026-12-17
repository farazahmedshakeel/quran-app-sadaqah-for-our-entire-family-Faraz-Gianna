package com.deen.app;

import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.os.Build;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "DeenWidget")
public class DeenWidgetPlugin extends Plugin {

    @PluginMethod
    public void sync(PluginCall call) {
        String payload = call.getString("payload");
        if (payload == null) {
            call.reject("Missing widget payload");
            return;
        }
        Context context = getContext();
        context.getSharedPreferences(DeenWidgetProvider.PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(DeenWidgetProvider.KEY_PAYLOAD, payload)
            .apply();
        DeenWidgetProvider.updateAll(context);
        call.resolve();
    }

    @PluginMethod
    public void pin(PluginCall call) {
        Context context = getContext();
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O || context == null) {
            resolvePinned(call, false);
            return;
        }
        final AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (!manager.isRequestPinAppWidgetSupported()) {
            resolvePinned(call, false);
            return;
        }
        final ComponentName provider = new ComponentName(context, DeenWidgetProvider.class);
        if (getActivity() == null) {
            resolvePinned(call, false);
            return;
        }
        getActivity().runOnUiThread(() -> {
            boolean requested = manager.requestPinAppWidget(provider, null, null);
            resolvePinned(call, requested);
        });
    }

    private void resolvePinned(PluginCall call, boolean pinned) {
        JSObject result = new JSObject();
        result.put("pinned", pinned);
        call.resolve(result);
    }
}
