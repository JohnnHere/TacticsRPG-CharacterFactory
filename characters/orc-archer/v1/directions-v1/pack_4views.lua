local root = app.params.root .. "/"
local pkgDir = root .. "characters/orc-archer/v1/directions-v1/package/Idle/"
local aseDir = root .. "characters/orc-archer/source/aseprite/"
local views = { "front_r", "front_l", "back_r", "back_l" }

for _, v in ipairs(views) do
  local pngPath = pkgDir .. "orc_archer_idle_" .. v .. "_00.png"
  local s = app.open(pngPath)
  assert(s ~= nil and s.width == 128 and s.height == 128, "Failed opening " .. pngPath)
  s.layers[1].name = "body"
  local rear = s:newLayer()
  rear.name = "weaponBack"
  rear.stackIndex = 1
  s:newLayer().name = "weaponFront"
  s:newLayer().name = "handFront"
  s.frames[1].duration = 0.400
  s:newTag(1, 1).name = v
  local masterPath = aseDir .. "idle_" .. v .. ".aseprite"
  s:saveAs(masterPath)
  s:close()

  local r = app.open(masterPath)
  assert(r ~= nil and #r.layers == 4)
  local pic = Image(r.spec)
  pic:drawSprite(r, 1)
  pic:saveAs(pngPath)
  r:close()
end
