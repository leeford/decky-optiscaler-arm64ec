import { DropdownItem, Field, PanelSection, PanelSectionRow, ToggleField } from "@decky/ui";
import { toaster } from "@decky/api";
import { useCallback, useEffect, useState } from "react";

import { Live, getLive, setFfxVersion, setOverlay, setUpscaler } from "./api";

const NAMES: Record<string, string> = {
  sgsr1: "SGSR 1",
  sgsr2: "SGSR 2",
  fsr21: "FSR 2.1",
  fsr22: "FSR 2.2",
  fsr31: "FSR 3.1",
  ffx: "FSR (FFX)",
  xess: "XeSS",
  xess_12: "XeSS (DX12)",
  fsr21_12: "FSR 2.1 (DX12)",
  fsr22_12: "FSR 2.2 (DX12)",
  ffx_12: "FSR FFX (DX12)",
};
const name = (code: string) => NAMES[code] ?? code;

function Line({ label, value }: { label: string; value: string }) {
  return (
    <PanelSectionRow>
      <Field childrenLayout="below" label={label} focusable={true} bottomSeparator="none">
        {value}
      </Field>
    </PanelSectionRow>
  );
}

export function LiveTab({ visible }: { visible: boolean }) {
  const [appid, setAppid] = useState("");
  const [live, setLive] = useState<Live | null>(null);

  const refresh = useCallback(async () => {
    const running = String((window as any).SteamUIStore?.RunningApps?.[0]?.appid ?? "");
    setAppid(running);
    if (!running) return setLive(null);
    try {
      const next = await getLive(running);
      setLive(next.ok ? next : null);
    } catch {
      setLive(null);
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    void refresh();
    const timer = setInterval(() => void refresh(), 1500);
    return () => clearInterval(timer);
  }, [visible, refresh]);

  const choose = async (code: string) => {
    const result = await setUpscaler(appid, code);
    if (!result.ok) toaster.toast({ title: "OptiScaler", body: result.error });
    await refresh();
  };

  const chooseVersion = async (version: string) => {
    const result = await setFfxVersion(appid, version);
    if (!result.ok) toaster.toast({ title: "OptiScaler", body: result.error });
    await refresh();
  };

  const showOverlay = async (show: boolean) => {
    const result = await setOverlay(appid, show);
    if (!result.ok) toaster.toast({ title: "OptiScaler", body: result.error });
    await refresh();
  };

  const versions = (live?.active ? live.versions : undefined) ?? [];
  const status = !appid
    ? "Start a game first."
    : !live
      ? "Checking..."
      : !live.installed
        ? "Not installed in this game. Use the Setup tab."
        : live.active
          ? "Running"
          : live.seen
            ? "Not responding. Restart the game."
            : "Not seen yet. Restart the game, or reinstall with the latest build.";

  const options = (live?.active ? live.options : undefined) ?? [];

  return (
    <PanelSection>
      <Line label="Status" value={status} />
      {live?.active && (
        <>
          <Line label="Game is sending" value={live.input || "Nothing yet. Enable DLSS, FSR or XeSS in the game."} />
          {live.upscaler && <Line label="Upscaling with" value={name(live.upscaler)} />}
          {live.render && <Line label="Resolution" value={`${live.render} to ${live.output}`} />}
        </>
      )}
      {live?.active && (
        <PanelSectionRow>
          <ToggleField
            label="Show on screen"
            description="FPS, upscaler and resolution"
            checked={!!live.overlay}
            onChange={(show) => void showOverlay(show)}
          />
        </PanelSectionRow>
      )}
      {options.length > 0 && (
        <PanelSectionRow>
          <DropdownItem
            layout="below"
            label="Upscaler"
            menuLabel="Upscaler"
            rgOptions={options.map((code) => ({ data: code, label: name(code) }))}
            selectedOption={live?.choice || live?.upscaler}
            onChange={(option) => void choose(option.data as string)}
          />
        </PanelSectionRow>
      )}
      {versions.length > 0 && (
        <PanelSectionRow>
          <DropdownItem
            layout="below"
            label="FSR version"
            menuLabel="FSR version"
            rgOptions={versions.map((version) => ({ data: version, label: `FSR ${version}` }))}
            selectedOption={live?.version}
            onChange={(option) => void chooseVersion(option.data as string)}
          />
        </PanelSectionRow>
      )}
    </PanelSection>
  );
}
