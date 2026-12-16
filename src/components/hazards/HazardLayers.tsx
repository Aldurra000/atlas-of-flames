import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { latLonToXYZ } from "@/lib/fire/geo";
import { useFire } from "@/lib/fire/store";
import { useHazards } from "@/lib/hazards/store";
import { CATEGORIES, CATEGORY_META, type Category, type HazardEvent } from "@/lib/hazards/types";

function CategoryMarkers({ events, category }: { events: HazardEvent[]; category: Category }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const geometry = useMemo(() => {
    if (category === "earthquakes") return new THREE.OctahedronGeometry(1);
    if (category === "storms") return new THREE.TorusGeometry(1, 0.3, 6, 12);
    if (category === "landslides") return new THREE.ConeGeometry(0.8, 1.7, 4);
    if (category === "drought") return new THREE.IcosahedronGeometry(1, 0);
    return new THREE.SphereGeometry(1, 8, 6);
  }, [category]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const matrix = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      z = new THREE.Vector3(0, 0, 1);
    events.forEach((e, i) => {
      const pos = new THREE.Vector3(...latLonToXYZ(e.lat, e.lon, 1.013));
      q.setFromUnitVectors(z, pos.clone().normalize());
      matrix.compose(pos, q, new THREE.Vector3(0.013, 0.013, 0.013));
      mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    const color = getComputedStyle(document.documentElement)
      .getPropertyValue(CATEGORY_META[category].token)
      .trim();
    const material = mesh.material;
    if (material instanceof THREE.MeshBasicMaterial && color) material.color.set(color);
  }, [events, category]);
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (mesh && mesh.material instanceof THREE.MeshBasicMaterial)
      mesh.material.opacity = 0.8 + Math.sin(clock.elapsedTime * 1.5) * 0.12;
  });
  const select = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 5 || e.instanceId === undefined) return;
    const event = events[e.instanceId];
    if (!event) return;
    e.stopPropagation();
    useFire
      .getState()
      .set({
        selection: null,
        focus: { lat: event.lat, lon: event.lon, dist: 1.8 },
        autoRotate: false,
      });
    useHazards.getState().set({ selected: event });
  };
  if (!events.length) return null;
  return (
    <instancedMesh
      key={`${category}-${events.length}`}
      ref={ref}
      args={[geometry, undefined, events.length]}
      onClick={select}
      frustumCulled={false}
    >
      <meshBasicMaterial transparent opacity={0.9} toneMapped={false} />
    </instancedMesh>
  );
}

function EventBoundary({ event }: { event: HazardEvent }) {
  const geometry = useMemo(() => {
    const vertices: number[] = [];
    const ring = event.boundary ?? [];
    for (let i = 1; i < ring.length; i++) {
      const a = ring[i - 1],
        b = ring[i];
      if (a && b)
        vertices.push(...latLonToXYZ(a[1], a[0], 1.006), ...latLonToXYZ(b[1], b[0], 1.006));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3));
    return g;
  }, [event]);
  const material = useRef<THREE.LineBasicMaterial>(null);
  useLayoutEffect(() => {
    const c = getComputedStyle(document.documentElement)
      .getPropertyValue(CATEGORY_META[event.category].token)
      .trim();
    if (material.current && c) material.current.color.set(c);
  }, [event.category]);
  return (
    <lineSegments geometry={geometry} raycast={() => null}>
      <lineBasicMaterial ref={material} transparent opacity={0.8} />
    </lineSegments>
  );
}

export function HazardLayers({ events }: { events: HazardEvent[] }) {
  const groups = useMemo(
    () =>
      CATEGORIES.map((category) => ({
        category,
        events: events.filter((e) => e.category === category),
      })),
    [events],
  );
  return (
    <group>
      {groups.map((g) => (
        <CategoryMarkers key={g.category} {...g} />
      ))}
      {events
        .filter((e) => e.boundary)
        .map((event) => (
          <EventBoundary key={`boundary-${event.id}`} event={event} />
        ))}
    </group>
  );
}
