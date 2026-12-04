'use client';

import LightTunnel from "@/components/people/light-tunnel";

export function SiteTunnel() {
  return (
    <LightTunnel
      cableColor="#8894ff"
      pulseColor="#eaf7ff"
      tunnelColor="#03b3c3"
      tunnelOpacity={0.06}
      cableCount={48}
      thickness={0.3}
      rimWidth={0.2}
      waviness={0.35}
      sway={0.8}
      bend={0.45}
      speed={0.05}
      pulseSpeed={1.8}
      pulseLength={0.42}
      pulseBlend={0.65}
      pulseDensity={0.3}
      size={1.05}
      glow={0.9}
      fadeNear={0.42}
      fadeFar={2.15}
      brightness={0.9}
      opacity={0.9}
    />
  );
}

export function SiteBackground() {
  return (
    <div className="site-backdrop" aria-hidden="true">
      <SiteTunnel />
    </div>
  );
}
