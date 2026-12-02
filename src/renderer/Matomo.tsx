import { SettingStore } from "@sleek-types";
import React, { useEffect, useRef } from "react";

interface MatomoComponentProps {
  settings: SettingStore;
}

const environment = process.env.NODE_ENV;
const matomoScriptId = "matomo-container-script";

const MatomoComponent: React.FC<MatomoComponentProps> = ({ settings }) => {
  const channelRef = useRef(settings.channel);

  useEffect(() => {
    channelRef.current = settings.channel;
  }, [settings.channel]);

  useEffect(() => {
    window._paq = window._paq || [];
    if (!settings.matomo) {
      window._paq.push(["optUserOut"]);
      return;
    }
    window._paq.push(["forgetUserOptOut"]);

    const userId =
      environment === "development" ? "Dev" : settings.anonymousUserId;
    if (!userId || document.getElementById(matomoScriptId)) {
      return;
    }
    const matomoContainer: string =
      environment === "development"
        ? "https://cdn.matomo.cloud/sleek.matomo.cloud/container_6M5kvI3a_dev_4c74bcb779ad2c9f7e27f0d7.js"
        : "https://cdn.matomo.cloud/sleek.matomo.cloud/container_6M5kvI3a.js";
    window._mtm = window._mtm || [];
    window._mtm.push({
      "mtm.startTime": new Date().getTime(),
      event: "mtm.Start",
      anonymousUserId: userId,
      version: window.api.appVersion() ?? null,
      channel: channelRef.current,
    });
    const d = document,
      g = d.createElement("script"),
      s = d.getElementsByTagName("script")[0];
    g.id = matomoScriptId;
    g.async = true;
    g.src = matomoContainer;
    s.parentNode?.insertBefore(g, s);
  }, [settings.matomo, settings.anonymousUserId]);

  return <></>;
};

export default MatomoComponent;
