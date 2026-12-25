#include <mountain_lake_tree_sway>

uniform mat4 uMeshToTree, uTreeToMesh;
/** foot of the trunk */
uniform vec3 uTree;
varying vec3 vPosition, vNormal;
/** metres from the axis of the trunk */
varying float vReach;

void main() {
  vec3 point = (uMeshToTree * vec4(position, 1.0)).xyz;
  vec3 swayed = sway(point);
  vReach = length(point.xz);
  vPosition = swayed + uTree;
  vNormal = mat3(uMeshToTree) * normal;
  gl_Position = projectionMatrix * modelViewMatrix * uTreeToMesh * vec4(swayed, 1.0);
}
