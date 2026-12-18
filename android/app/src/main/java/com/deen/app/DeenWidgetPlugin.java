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
        context.getSharedPreferences(DeenWidgetRenderer.PREFS, Context.MODE_PRIVATE)
            .edit()
            .putString(DeenWidgetRenderer.KEY_PAYLOAD, payload)
            .apply();
        DeenWidgetRenderer.updateAll(context, true);
        DeenWidgetRenderer.updateAll(context, false);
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
        String type = call.getString("type", "auto");
        final ComponentName provider = new ComponentName(
            context,
            "manual".equals(type) ? DeenWidgetStaticProvider.class : DeenWidgetProvider.class
        );
        if (getActivity() == null) {
            resolvePinned(call, false);
            return;
        }
        final String template = call.getString("template", "");
        final boolean auto = !"manual".equals(type);
        getActivity().runOnUiThread(() -> {
            DeenWidgetRenderer.setPendingTemplate(context, auto, template);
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
