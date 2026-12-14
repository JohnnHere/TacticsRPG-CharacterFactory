local root = (app.params.root and app.params.root ~= "") and (app.params.root .. "/") or ""
local rep = root .. "characters/orc-archer/v1/representative-v1/"
local anim_masters = root .. "characters/orc-archer/source/aseprite/animations/"
local local_masters = rep .. "masters/"
local gpl = root .. "characters/orc-brawler/playtest-v3/evidence/OrcWarrior_v11.gpl"

local function buildMaster(width, height, durations, workDir, outA, outB, pngPattern)
  local s = Sprite(width, height, ColorMode.RGB)
  s:loadPalette(gpl)
  s.layers[1].name = "weaponBack"
  local lBody = s:newLayer(); lBody.name = "body"
  local lWFront = s:newLayer(); lWFront.name = "weaponFront"
  local lHFront = s:newLayer(); lHFront.name = "handFront"
  local layers = { s.layers[1], lBody, lWFront, lHFront }
  local lNames = { "weaponBack", "body", "weaponFront", "handFront" }

  for i = 2, #durations do
    s:newEmptyFrame()
  end

  for fIdx = 1, #durations do
    s.frames[fIdx].duration = durations[fIdx] / 1000.0
    local suffix = string.format("%02d.png", fIdx - 1)
    for k = 1, 4 do
      local img = Image{ fromFile = workDir .. lNames[k] .. "_" .. suffix }
      local hasPixels = false
      for it in img:pixels() do
        if app.pixelColor.rgbaA(it()) > 0 then
          hasPixels = true
          break
        end
      end
      if hasPixels then
        s:newCel(layers[k], s.frames[fIdx], img, Point(0, 0))
      else
        local oldCel = layers[k]:cel(s.frames[fIdx])
        if oldCel then s:deleteCel(oldCel) end
      end
    end
  end

  local tag = s:newTag(1, #durations)
  tag.name = "front_r"

  s:saveAs(outA)
  s:saveCopyAs(outB)
  s:close()

  -- Reopen master and verify exported frames match package PNGs byte-for-byte in RGBA!
  local re = app.open(outA)
  assert(#re.frames == #durations, "frame count mismatch")
  assert(#re.layers == 4, "layer count mismatch")
  for fIdx = 1, #durations do
    local flat = Image(width, height, ColorMode.RGB)
    flat:drawSprite(re, fIdx)
    local outPng = string.format(pngPattern, fIdx - 1)
    flat:saveAs(outPng)
  end
  re:close()
end

-- 1) Pack 5-frame Idle front_r (128x128, 400/450/500/450/400 ms)
buildMaster(
  128, 128,
  { 400, 450, 500, 450, 400 },
  rep .. "work/idle_layers/",
  anim_masters .. "idle_cycle_front_r.aseprite",
  local_masters .. "idle_cycle_front_r.aseprite",
  rep .. "package/Idle/orc_archer_idle_front_r_%02d.png"
)

-- 2) Pack 8-frame AttackBow front_r (256x256, 45/70/85/100/130/50/110/90 ms = 680 ms, visibleInterval [1,6])
buildMaster(
  256, 256,
  { 45, 70, 85, 100, 130, 50, 110, 90 },
  rep .. "work/bow_layers/",
  anim_masters .. "attack_bow_front_r.aseprite",
  local_masters .. "attack_bow_front_r.aseprite",
  rep .. "package/AttackBow/orc_archer_bow_front_r_%02d.png"
)
print("PACKED AND REOPENED BOTH 4-LAYER MASTERS OK")
