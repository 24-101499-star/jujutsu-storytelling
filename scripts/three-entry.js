// Only the Three.js classes world.js uses, bundled as a classic global (THREE)
// so the site keeps working from file:// without ES-module CORS issues.
export {
  WebGLRenderer, Scene, OrthographicCamera, PerspectiveCamera, Mesh, Group, InstancedMesh,
  PlaneGeometry, BoxGeometry, SphereGeometry, TubeGeometry, BufferGeometry, BufferAttribute,
  ShaderMaterial, MeshBasicMaterial, LineBasicMaterial, LineSegments, Line, Points,
  TextureLoader, CanvasTexture, WebGLRenderTarget, FogExp2, Raycaster, CatmullRomCurve3,
  Vector2, Vector3, Vector4, Matrix4, Quaternion, Color, ColorManagement,
  SRGBColorSpace, LinearSRGBColorSpace, NoColorSpace, LinearFilter, LinearMipmapLinearFilter,
  AdditiveBlending, NormalBlending, BackSide, FrontSide, DoubleSide, RepeatWrapping, ClampToEdgeWrapping,
} from 'three';
