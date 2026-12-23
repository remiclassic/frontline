"""Isolated ear insert round trip. Requires trimesh and numpy.
python plume.py export insert.glb
python plume.py import edited.glb candidate.json
Review the candidate in place of ear.json. Use one mesh, meters, Y-up, outward -Z.
"""
import sys,json
import numpy as np
import trimesh
from pathlib import Path
root=Path(__file__).parent
def read_glb(path):
    mesh=trimesh.load_scene(path,process=False).to_mesh()
    xyz=mesh.vertices*1000
    if not 0<len(mesh.faces)<=500 or not np.isfinite(xyz).all() or np.abs(xyz).max()>190:
        raise ValueError('Check the face budget, units and origin of the insert')
    return dict(positions=xyz.round(4).tolist(),faces=mesh.faces.tolist())
if __name__=='__main__':
    mode,path=sys.argv[1:3]
    if mode=='export':
        data=json.loads((root/'ear.json').read_text())
        mesh=trimesh.Trimesh(np.array(data['positions'])/1000,data['faces'],process=False)
        mesh.export(path)
        result=read_glb(path)
        assert np.allclose(data['positions'],result['positions']) and result['faces']==data['faces']
    elif mode=='import':
        with open(sys.argv[3],'x') as target:
            json.dump(read_glb(path),target,indent=2)
    else:
        raise ValueError('Use export or import')
