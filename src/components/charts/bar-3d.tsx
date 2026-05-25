"use client";

import { useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Text, Environment } from "@react-three/drei";
import * as THREE from "three";

interface BarProps {
  value: number; // 0 to 100
  label: string;
  position: [number, number, number];
  color: string;
}

function Bar({ value, label, position, color }: BarProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const targetHeight = (value / 100) * 4;

  useFrame((state, delta) => {
    if (meshRef.current) {
      // Animate growth
      meshRef.current.scale.y = THREE.MathUtils.damp(meshRef.current.scale.y, targetHeight, 4, delta);
      meshRef.current.position.y = position[1] + meshRef.current.scale.y / 2;
    }
  });

  return (
    <group>
      <mesh ref={meshRef} position={[position[0], position[1], position[2]]} scale={[1, 0.1, 1]} castShadow receiveShadow>
        <boxGeometry args={[0.8, 1, 0.8]} />
        <meshStandardMaterial color={color} roughness={0.2} metalness={0.8} />
      </mesh>
      <Text 
        position={[position[0], position[1] - 0.5, position[2]]} 
        fontSize={0.3} 
        color="#888888" 
        anchorX="center" 
        anchorY="middle"
      >
        {label}
      </Text>
      <Text 
        position={[position[0], position[1] + targetHeight + 0.5, position[2]]} 
        fontSize={0.4} 
        color={color} 
        anchorX="center" 
        anchorY="middle"
      >
        {Math.round(value)}
      </Text>
    </group>
  );
}

function Scene({ scores }: { scores: { label: string; value: number; color: string }[] }) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.getElapsedTime() * 0.5) * 0.2;
    }
  });

  return (
    <group ref={groupRef} position={[0, -1, 0]}>
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 5]} intensity={1} castShadow />
      <Environment preset="city" />
      
      {/* Base platform */}
      <mesh position={[0, -0.25, 0]} receiveShadow>
        <cylinderGeometry args={[4, 4, 0.2, 32]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.8} />
      </mesh>

      {/* Grid lines */}
      <gridHelper args={[8, 8, "#333", "#222"]} position={[0, -0.14, 0]} />

      {scores.map((score, idx) => {
        const xOffset = (idx - (scores.length - 1) / 2) * 1.5;
        return (
          <Bar 
            key={idx} 
            value={score.value} 
            label={score.label} 
            position={[xOffset, -0.1, 0]} 
            color={score.color} 
          />
        );
      })}
    </group>
  );
}

export function BarChart3D({ scores }: { scores: { label: string; value: number; color: string }[] }) {
  return (
    <div className="w-full h-[400px]">
      <Canvas shadows camera={{ position: [0, 4, 8], fov: 45 }}>
        <Scene scores={scores} />
      </Canvas>
    </div>
  );
}
