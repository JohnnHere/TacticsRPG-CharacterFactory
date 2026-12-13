"""Validate existing exports with the external Pixel Here checkout, without rendering."""
import hashlib
import json
from pathlib import Path
import sys

sys.dont_write_bytecode = True
engine = Path(sys.argv[1]).resolve()
sys.path.insert(0, str(engine / 'src'))
from pixel_here.contracts.validation import validate_character_spec_full
from pixel_here.palettes import load_palette, rgb_to_hex
import jsonschema

base = Path(__file__).resolve().parents[1] / 'reports' / 'style-v2'
schema = (engine / 'schemas/v2/StyleProfile.schema.json').read_bytes()
validator = jsonschema.Draft202012Validator(json.loads(schema))
checks = []
for file in sorted((base / 'exports').glob('*/pixel-here.*.json')):
    if file.name not in ('pixel-here.style.json', 'pixel-here.reference.json'):
        continue
    style = json.loads(file.read_bytes())
    validator.validate(style)
    # This minimal identity exercises the contract only, never the rig.
    example = {'schema_version': '2.0.0', 'character_id': 'ValidationOnly', 'display_name': 'Validation only'}
    result = validate_character_spec_full(example, style_profile_payload=style)
    if not result['valid']:
        raise ValueError((file, result['errors']))
    gpl = file.with_name('idle-v11.gpl' if style['palette_mode'] == 'exact_lock' else 'suggested.gpl')
    colors = [rgb_to_hex(c).upper() for c in load_palette(gpl)]
    if colors != style['palette_hex']:
        raise ValueError(f'GPL mismatch: {gpl}')
    checks.append({'file': file.relative_to(base).as_posix(), 'sha256': hashlib.sha256(file.read_bytes()).hexdigest(),
                   'colors': len(colors), 'warnings': result['warnings']})
if not checks:
    raise ValueError('Run style-export first')
print(json.dumps({'schemaSha256': hashlib.sha256(schema).hexdigest(), 'validated':len(checks), 'files':checks}, indent=2))
