"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { AdditiveBlending, Color, type ShaderMaterial } from "three";
import { particleRandom, spiralPoint } from "@/components/visualization/particle-layout";

// The supplied ParticleGalaxy's spiral buffers and point shader share Orbit's
// renderer and camera, so the map keeps one WebGL context and one set of controls.
interface ParticleGalaxyProps {
  colors: readonly [string, string, string];
  particleCount: number;
  particleSize: number;
  spread: number;
  density: number;
  glow: number;
  seed: number;
  spiralArms?: number;
  mode?: "galaxy" | "starfield";
  pulsate?: boolean;
  paused?: boolean;
}

const vertexShader = `
  attribute float scale;
  attribute float luminosity;
  uniform float uTime;
  uniform float uSize;
  uniform float uPixelRatio;
  uniform float uPulsate;
  varying vec3 vColor;
  varying float vLuminosity;

  void main() {
    vec4 viewPosition = modelViewMatrix * vec4(position, 1.0);
    float depth = max(1.0, -viewPosition.z);
    gl_Position = projectionMatrix * viewPosition;
    gl_PointSize = clamp(uSize * scale * uPixelRatio * 29.0 / (depth + 4.0), 1.0, 15.0);
    vColor = color;
    vLuminosity = luminosity * (1.0 + uPulsate * 0.16 * sin(uTime * 0.62 + position.x * 12.0 + position.z * 7.0));
  }
`;

const fragmentShader = `
  uniform float uGlow;
  uniform float uDensity;
  varying vec3 vColor;
  varying float vLuminosity;

  void main() {
    float radius = length(gl_PointCoord - vec2(0.5)) * 2.0;
    float core = 1.0 - smoothstep(0.04, 0.56, radius);
    float halo = (1.0 - smoothstep(0.14, 1.0, radius)) * 0.65;
    float alpha = (core + halo * uGlow) * uDensity * vLuminosity;
    gl_FragColor = vec4(vColor, alpha);
    #include <colorspace_fragment>
  }
`;

export function ParticleGalaxy({
  colors, particleCount, particleSize, spread, density, glow, seed,
  spiralArms = 3, mode = "galaxy", pulsate = false, paused = false,
}: ParticleGalaxyProps) {
  const shader = useRef<ShaderMaterial>(null);
  const pixelRatio = useThree((state) => state.viewport.dpr);
  const [innerColor, armColor, outerColor] = colors;

  const buffers = useMemo(() => {
    const position = new Float32Array(particleCount * 3);
    const color = new Float32Array(particleCount * 3);
    const scale = new Float32Array(particleCount);
    const luminosity = new Float32Array(particleCount);
    const random = particleRandom(seed);
    const palette = [new Color(innerColor), new Color(armColor), new Color(outerColor)];
    const tint = new Color();
    const coreColor = new Color("#e8f6ff");

    for (let index = 0; index < particleCount; index++) {
      const offset = index * 3;
      const brightness = random();
      if (mode === "starfield") {
        position[offset] = (random() - 0.5) * spread * 2;
        position[offset + 1] = -5 - random() * spread * 0.65;
        position[offset + 2] = (random() - 0.5) * spread * 2;
        tint.copy(palette[index % palette.length]);
        scale[index] = 0.8 + Math.pow(brightness, 5) * 4.8;
        luminosity[index] = 0.23 + brightness * 0.77;
      } else {
        const point = spiralPoint(index, random, spread, spiralArms);
        const distance = point.radius / spread;
        position[offset] = point.x;
        position[offset + 1] = point.y;
        position[offset + 2] = point.z;
        tint.copy(palette[index % palette.length]).lerp(coreColor, Math.pow(1 - distance, 2.5) * 0.62);
        scale[index] = 0.46 + Math.pow(brightness, 4) * 2.2;
        luminosity[index] = (0.42 + brightness * 0.58) * (1 - distance * 0.44);
      }
      tint.toArray(color, offset);
    }
    return { position, color, scale, luminosity };
  }, [armColor, innerColor, mode, outerColor, particleCount, seed, spiralArms, spread]);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uSize: { value: particleSize },
    uPixelRatio: { value: pixelRatio },
    uGlow: { value: glow / 100 },
    uDensity: { value: density },
    uPulsate: { value: pulsate ? 1 : 0 },
  }), [density, glow, particleSize, pixelRatio, pulsate]);

  useFrame((_, delta) => {
    if (pulsate && !paused && shader.current) {
      shader.current.uniforms.uTime.value += Math.min(delta, 0.05);
    }
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[buffers.position, 3]} />
        <bufferAttribute attach="attributes-color" args={[buffers.color, 3]} />
        <bufferAttribute attach="attributes-scale" args={[buffers.scale, 1]} />
        <bufferAttribute attach="attributes-luminosity" args={[buffers.luminosity, 1]} />
      </bufferGeometry>
      <shaderMaterial ref={shader} uniforms={uniforms}
        vertexShader={vertexShader} fragmentShader={fragmentShader} vertexColors transparent
        depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
    </points>
  );
}
