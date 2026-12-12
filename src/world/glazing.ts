import type { Material } from 'three';
import type { SkyUniforms } from '../game/Sky';

/** Use the same horizon and moving cloud field for tinted glass on buildings and the cab. */
export function glazing(material: Material, sky: SkyUniforms, cab = false) {
  material.customProgramCacheKey = () => (cab ? 'survey-cab' : 'window-glass');
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, sky);
    const interfaceGLSL = 'varying vec3 vGlazingPosition; varying float vGlass;\n';
    // The original GLB bakes the window colour into the enamel mesh's linear vertex colours.
    const mask = cab ? '1. - step(.009,distance(color.rgb,vec3(.036,.11,.137)))' : '1.';
    shader.vertexShader =
      interfaceGLSL +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vGlazingPosition = (modelMatrix * vec4(position,1.)).xyz;
      vGlass = ${mask};
    `,
      );
    shader.fragmentShader =
      interfaceGLSL +
      `
      uniform vec3 uHorizon,uZenith,uSun;
      uniform sampler2D uNoise;
      uniform float uTime,uNight,uClouds;
    ` +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec3 gaze = normalize(vGlazingPosition-cameraPosition);
      vec3 outward = inverseTransformDirection(normal,viewMatrix);
      vec3 reflected = reflect(gaze,outward);
      float rim = pow(max(0.,1.-abs(dot(outward,gaze))),3.);
      vec3 light = mix(uHorizon,uZenith,smoothstep(.01,.65,reflected.y));
      if(vGlass>.5){
        vec2 uv = reflected.xz / (max(.05,reflected.y)+.18);
        vec2 clouds = texture2D(uNoise,uv*.116+uTime*vec2(.0017,-.0006)).rb;
        float skyline = .065 + .135*texture2D(uNoise,reflected.xz*2.1).b;
        float skyView = smoothstep(skyline-.04,skyline+.056,reflected.y+.055*(clouds.r-.5)${cab ? '+.125' : ''});
        vec3 glass = mix(vec3(.015,.047,.054),light*vec3(.38,.66,.85),skyView);
        glass *= .65 + .6*clouds.r;
        glass += .68*pow(max(0.,dot(reflected,uSun)),200.)*(1.-uClouds);
        outgoingLight = mix(outgoingLight,glass,(.47+.21*rim)*(1.-.82*uNight));
      } else {
        outgoingLight += light * (.025+.115*rim) * max(.0,reflected.y);
      }
      #include <opaque_fragment>
    `,
      );
  };
}
