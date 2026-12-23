"""Run via Unreal Python commandlet in a project containing Content/Protector."""
import os
import unreal as u

root = u.Paths.project_dir()
for folder in ['Protector_UE5', 'Protector_UE4']:
    base = '/Game/Protector/' + folder + '/Animation'
    for path in u.EditorAssetLibrary.list_assets(base):
        name = path.split('.')[-1]
        subfolder = os.path.dirname(path[len(base)+1:])
        # Keep in-place clips flat for bake-protector. Separate root-motion variants.
        if (folder.endswith('4') and '/Inplace/' not in path) or '/Execution/' in path:
            dest = os.path.join(root, folder, subfolder)
        else:
            dest = os.path.join(root, folder)
        filename = os.path.abspath(os.path.join(dest, name + '.fbx'))
        if os.path.isfile(filename) and os.path.getsize(filename):
            continue
        asset = u.load_asset(path)
        if not isinstance(asset, u.AnimSequence):
            continue
        os.makedirs(dest, exist_ok=True)
        task = u.AssetExportTask()
        task.object = asset
        task.filename = filename
        task.automated = True
        task.prompt = False
        task.replace_identical = True
        task.exporter = u.AnimSequenceExporterFBX()
        task.options = u.FbxExportOption()
        task.options.set_editor_property('export_preview_mesh', False)
        if not u.Exporter.run_asset_export_task(task):
            raise RuntimeError(filename)
        u.log('EXPORT ' + filename)
