import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { RotateCcw } from 'lucide-react';

/** Browser-only Three import, so SSR never evaluates a WebGL renderer. */
export function PrimarySolid({ onExplore, portuguese = false }: { onExplore: () => void; portuguese?: boolean }) {
  const host = useRef<HTMLDivElement>(null);
  const reset = useRef<(() => void) | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const el = host.current; if (!el) return;
    let stopped = false; let cleanup = () => {};
    void import('three').then(THREE => {
      if (stopped) return;
      try {
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(38, 1, .1, 100); camera.position.set(0, 1, 8);
        const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2)); el.appendChild(renderer.domElement);
        const tokens = getComputedStyle(el);
        const color = (name: string) => new THREE.Color(tokens.getPropertyValue(`--solid-${name}`).trim());
        const group = new THREE.Group(); scene.add(group);
        const cubeGeometry = new THREE.BoxGeometry(1.4, 1.4, 1.4), sphereGeometry = new THREE.SphereGeometry(.85, 32, 24);
        const cubeMaterial = new THREE.MeshStandardMaterial({ color: color('cube'), roughness: .6 });
        const sphereMaterial = new THREE.MeshStandardMaterial({ color: color('sphere'), roughness: .5 });
        const cube = new THREE.Mesh(cubeGeometry, cubeMaterial); cube.position.x = -1.2;
        const sphere = new THREE.Mesh(sphereGeometry, sphereMaterial); sphere.position.x = 1.2; group.add(cube, sphere);
        scene.add(new THREE.HemisphereLight(color('light'), color('ground'), 2.5));
        const light = new THREE.DirectionalLight(color('light'), 3); light.position.set(3, 4, 6); scene.add(light);
        group.rotation.set(.22, .35, 0);
        const draw = () => renderer.render(scene, camera);
        const resize = () => { camera.aspect = el.clientWidth / Math.max(el.clientHeight, 1); camera.updateProjectionMatrix(); renderer.setSize(el.clientWidth, el.clientHeight); draw(); };
        const observer = new ResizeObserver(resize); observer.observe(el); resize();
        let pointer: { x: number; y: number } | null = null;
        const down = (e: PointerEvent) => { pointer = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); };
        const move = (e: PointerEvent) => { if (!pointer) return; group.rotation.y += (e.clientX-pointer.x)*.012; group.rotation.x += (e.clientY-pointer.y)*.012; pointer = { x:e.clientX,y:e.clientY }; draw(); };
        const up = () => { if (pointer) onExplore(); pointer = null; };
        const key = (e: KeyboardEvent) => { if (!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) return; e.preventDefault(); group.rotation.y += e.key==='ArrowLeft'?-.18:e.key==='ArrowRight'?.18:0; group.rotation.x += e.key==='ArrowUp'?-.18:e.key==='ArrowDown'?.18:0; draw(); onExplore(); };
        el.addEventListener('pointerdown',down); el.addEventListener('pointermove',move); el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up); el.addEventListener('keydown',key);
        reset.current = () => { group.rotation.set(.22,.35,0); draw(); };
        cleanup = () => { observer.disconnect(); el.removeEventListener('pointerdown',down);el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);el.removeEventListener('pointercancel',up);el.removeEventListener('keydown',key);cubeGeometry.dispose();sphereGeometry.dispose();cubeMaterial.dispose();sphereMaterial.dispose();renderer.dispose();renderer.domElement.remove();reset.current=null; };
      } catch { setError(true); }
    }).catch(() => setError(true));
    return () => { stopped = true; cleanup(); };
  }, [onExplore]);
  return <div className="my-4">
    <div ref={host} tabIndex={0} role="img" aria-label={portuguese ? 'Cubo e esfera giratórios' : 'Cubo y esfera giratorios'} className="primary-solid h-64 w-full touch-none bg-secondary" />
    {error && <p role="status">{portuguese ? 'Não foi possível abrir os objetos 3D.' : 'No se pudieron abrir los objetos 3D.'}</p>}
    <Button variant="outline" size="icon" title={portuguese ? 'Reiniciar objetos' : 'Reiniciar objetos'} aria-label="Reiniciar objetos" onClick={() => reset.current?.()}><RotateCcw /></Button>
  </div>;
}
