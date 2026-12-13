-- unify-orc-warrior-v11.lua
-- Wave 2 & 3 (Part B): Guardrails v11 unification for OrcWarrior (orc-v1)
-- Executed via Aseprite CLI (--batch --noinapp) from TacticsRPG-CharacterFactory root.
-- Reads frozen final-candidate-v10 PNGs (read-only), saves editable .aseprite masters in
-- characters/orc-v1/source/aseprite/guardrails-v11/ and exports all 291 calibrated PNGs to
-- dist/orc-v1/guardrails-v11/Assets/Resources/Characters/OrcWarrior/.

local SRC_ROOT = "dist/orc-v1/final-candidate-v10/Assets/Resources/Characters/OrcWarrior"
local MASTER_ROOT = "characters/orc-v1/source/aseprite/guardrails-v11"
local DIST_ROOT = "dist/orc-v1/guardrails-v11/Assets/Resources/Characters/OrcWarrior"

local OUTLINE = { 12, 15, 18 } -- #0C0F12 (canonical VISUAL_GUARDRAILS.md ink)

-- Canonical OrcWarrior master material ramps (ordered strictly dark -> bright)
-- Total core body swatches = 1 + 10 + 6 + 5 + 5 = 27 (well below max 48)
-- Total armed swatches = 27 + 5 = 32 (well below max 64)
local RAMPS = {
  IRON = {
    {  24,  26,  32 }, -- 1: deep iron recess (#181A20)
    {  37,  40,  47 }, -- 2: iron shadow (#25282F)
    {  52,  55,  61 }, -- 3: iron base dark (#34373D)
    {  70,  73,  78 }, -- 4: iron mid dark (#46494E)
    {  89,  91,  96 }, -- 5: iron mid (#595B60)
    { 111, 113, 117 }, -- 6: iron mid-light (#6F7175)
    { 135, 137, 140 }, -- 7: iron bright (#87898C)
    { 162, 164, 167 }, -- 8: iron specular (#A2A4A7)
    { 194, 196, 199 }, -- 9: blade glint / pale steel (#C2C4C7)
    { 229, 228, 224 }, -- 10: tusk / eye highlight (#E5E4E0)
  },
  SKIN = {
    {  26,  41,  16 }, -- 1: deep skin crease (#1A2910)
    {  42,  63,  22 }, -- 2: skin shadow (#2A3F16)
    {  58,  84,  30 }, -- 3: skin base dark (#3A541E)
    {  77, 107,  38 }, -- 4: skin mid (#4D6B26)
    {  94, 123,  44 }, -- 5: skin highlight (#5E7B2C)
    { 116, 139,  54 }, -- 6: skin peak (#748B36)
  },
  CRIMSON = {
    {  35,  14,  22 }, -- 1: deep cloth shadow (#230E16)
    {  54,  23,  31 }, -- 2: cloth dark (#36171F)
    {  75,  34,  38 }, -- 3: cloth mid (#4B2226)
    {  99,  48,  46 }, -- 4: cloth light (#63302E)
    { 125,  64,  59 }, -- 5: cloth highlight (#7D403B)
  },
  LEATHER = {
    {  37,  25,  22 }, -- 1: deep leather shadow (#251916)
    {  58,  41,  33 }, -- 2: leather dark (#3A2921)
    {  82,  59,  43 }, -- 3: leather / oak mid (#523B2B)
    { 107,  78,  54 }, -- 4: leather / oak light (#6B4E36)
    { 134, 100,  69 }, -- 5: oak highlight (#866445)
  },
  STEEL = {
    {  42,  53,  62 }, -- 1: cool blade dark (#2A353E)
    {  65,  82,  97 }, -- 2: cool blade mid-dark (#415261)
    {  98, 119, 136 }, -- 3: cool blade mid (#627788)
    { 137, 158, 169 }, -- 4: cool blade bright (#899EA9)
    { 181, 199, 207 }, -- 5: cool blade bevel glint (#B5C7CF)
  },
}

local function lum(r, g, b)
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255.0
end

local function clamp(v, lo, hi)
  if v < lo then return lo end
  if v > hi then return hi end
  return v
end

local function packRgba(r, g, b, a)
  return app.pixelColor.rgba(r, g, b, a)
end

local function nearestInRamp(r, g, b, ramp)
  local bestIdx = 1
  local bestDist = 1e18
  for i = 1, #ramp do
    local c = ramp[i]
    local dr = r - c[1]
    local dg = g - c[2]
    local db = b - c[3]
    local d = dr * dr * 0.30 + dg * dg * 0.59 + db * db * 0.11
    if d < bestDist then
      bestDist = d
      bestIdx = i
    end
  end
  return bestIdx
end

local function classifyPixel(r, g, b, allowCoolSteel)
  local l = lum(r, g, b)
  local mx = math.max(r, math.max(g, b))

  -- Very dark near-black ink -> canonical #0C0F12 outline
  if mx <= 19 or l <= 0.072 then
    if g >= r + 6 and g >= b + 6 and g >= 22 then
      return "SKIN", 1
    end
    return "OUTLINE", 1
  end

  -- Green Orc Skin
  if g >= r + 5 and g >= b + 8 then
    return "SKIN", nearestInRamp(r, g, b, RAMPS.SKIN)
  end

  -- Warm Leather / Oak Haft vs Crimson War Cloth (separated cleanly by hue ratio (g-b)/(r-b))
  if r >= g + 5 and r >= b + 6 then
    local span = math.max(1, r - b)
    local warmRatio = (g - b) / span
    if g >= b + 4 and warmRatio >= 0.18 then
      return "LEATHER", nearestInRamp(r, g, b, RAMPS.LEATHER)
    else
      return "CRIMSON", nearestInRamp(r, g, b, RAMPS.CRIMSON)
    end
  end

  -- Cool Forged Blade Steel (for faceted-sword-b and militia-axe blades)
  if allowCoolSteel and b >= r + 6 and g >= r + 3 then
    return "STEEL", nearestInRamp(r, g, b, RAMPS.STEEL)
  end

  -- Default: Dark Forged Iron / Chainmail / Steel / Tusk
  return "IRON", nearestInRamp(r, g, b, RAMPS.IRON)
end

local function swatchColor(rampName, stepIdx)
  if rampName == "OUTLINE" then
    return OUTLINE[1], OUTLINE[2], OUTLINE[3]
  end
  local ramp = RAMPS[rampName]
  local idx = clamp(stepIdx, 1, #ramp)
  local c = ramp[idx]
  return c[1], c[2], c[3]
end

local function ensureDir(dirPath)
  app.fs.makeAllDirectories(dirPath)
end

-- Calibrate a single frame Image in-place
local function calibrateFrame(img, opts)
  local w = img.width
  local h = img.height
  local allowCoolSteel = opts.allowCoolSteel or false
  local dir = opts.dir or "front_r"
  local isWeapon = opts.isWeapon or false
  local isFacetedSwordB = opts.isFacetedSwordB or false
  local clipName = opts.clipName or ""
  local targetGroundY = opts.targetGroundY -- nil for weapons, 126 for 128x128, 190 for 256x256

  -- Pass 1: Binary alpha + classify every opaque pixel into canonical material ramps + compute bbox
  local rampGrid = {}
  local stepGrid = {}
  local alphaGrid = {}
  local minX, maxX, minY, maxY = w, -1, h, -1
  local origOpaqueCount = 0
  local sumX, sumY = 0, 0

  for y = 0, h - 1 do
    local rowOff = y * w
    for x = 0, w - 1 do
      local px = img:getPixel(x, y)
      local a = app.pixelColor.rgbaA(px)
      local idx = rowOff + x
      if a < 128 then
        alphaGrid[idx] = 0
      else
        local r = app.pixelColor.rgbaR(px)
        local g = app.pixelColor.rgbaG(px)
        local b = app.pixelColor.rgbaB(px)
        local rName, sIdx = classifyPixel(r, g, b, allowCoolSteel)
        alphaGrid[idx] = 255
        rampGrid[idx] = rName
        stepGrid[idx] = sIdx
        origOpaqueCount = origOpaqueCount + 1
        sumX = sumX + x
        sumY = sumY + y
        if x < minX then minX = x end
        if x > maxX then maxX = x end
        if y < minY then minY = y end
        if y > maxY then maxY = y end
      end
    end
  end

  if origOpaqueCount == 0 then return end

  local cx = sumX / origOpaqueCount
  local cy = sumY / origOpaqueCount
  local halfW = math.max(1.0, (maxX - minX) * 0.5)
  local halfH = math.max(1.0, (maxY - minY) * 0.5)

  local function isOpaque(x, y)
    if x < 0 or y < 0 or x >= w or y >= h then return false end
    return alphaGrid[y * w + x] == 255
  end

  local function pixelLumAt(x, y)
    if not isOpaque(x, y) then return 0.0 end
    local idx = y * w + x
    local r, g, b = swatchColor(rampGrid[idx], stepGrid[idx])
    return lum(r, g, b)
  end

  -- Pass 2: Directional top-left lighting rebalance on front_l and back_r
  -- Also subtle ramp enrichment on very sparse frames (< 16 colors, e.g. Defeat/Hit back_r & front_r)
  local newStepGrid = {}
  for idx = 0, w * h - 1 do
    newStepGrid[idx] = stepGrid[idx]
  end

  if not isWeapon and (dir == "front_l" or dir == "back_r") then
    local isBackR = (dir == "back_r")
    for y = minY, maxY do
      local rowOff = y * w
      local ny = (y - cy) / halfH
      for x = minX, maxX do
        local idx = rowOff + x
        if alphaGrid[idx] == 255 then
          local rName = rampGrid[idx]
          if rName ~= "OUTLINE" then
            local sIdx = stepGrid[idx]
            local maxStep = #RAMPS[rName]
            local nx = (x - cx) / halfW

            -- Check local pixel-art bevel relative to top-left light vector
            local lTL = (pixelLumAt(x - 1, y) + pixelLumAt(x, y - 1)) * 0.5
            local lBR = (pixelLumAt(x + 1, y) + pixelLumAt(x, y + 1)) * 0.5
            local selfL = pixelLumAt(x, y)
            local bevel = 0.0
            if lTL < selfL - 0.06 then bevel = bevel + 0.35 end
            if lBR < selfL - 0.06 then bevel = bevel - 0.35 end

            local delta = 0
            if isBackR then
              -- Strong top-left correction to fix inverted top-right lighting (dx=+3.1..+3.24 -> dx<=0)
              -- and expand flat 7..16-color frames cleanly within canonical material ramps
              if nx <= 0.05 and ny <= 0.25 then
                delta = 1
                if nx <= -0.18 and ny <= -0.05 and (bevel > 0 or sIdx >= 3) then
                  delta = 2
                end
              elseif nx <= -0.10 then
                delta = 1
              elseif nx >= 0.12 then
                delta = -1
                if nx >= 0.25 and sIdx >= 5 then
                  delta = -2
                end
              end
              -- Preserve deep crevice readability while lifting upper-left highlights
              if delta > 0 and sIdx == 1 and ny > 0.0 then delta = 0 end
            else
              -- front_l: relight from top-left so it is no longer a raw horizontal mirror of front_r
              local score = -0.85 * nx - 0.32 * ny + bevel
              if score >= 0.22 then
                delta = 1
                if score >= 0.78 and sIdx >= 3 and sIdx <= maxStep - 2 then
                  delta = 2
                end
              elseif score <= -0.22 then
                delta = -1
              end
              -- Do not blow out dark creases or pure eye/tooth highlights
              if rName == "IRON" and sIdx >= 9 then delta = 0 end
              if delta > 0 and sIdx == 1 and nx > -0.2 then delta = 0 end
            end

            -- Cap highlights safely within each ramp
            local upperCap = maxStep
            if rName == "IRON" and sIdx <= 8 then upperCap = 8 end
            newStepGrid[idx] = clamp(sIdx + delta, 1, upperCap)
          end
        end
      end
    end
    stepGrid = newStepGrid
  end

  -- Special subtle shading enrichment for sparse Defeat/Hit frames originally quantized to 7-15 colors
  if not isWeapon and (clipName == "Defeat" or clipName == "Hit") then
    -- Count unique swatches so far
    local seen = {}
    local uniqueCount = 0
    for y = minY, maxY do
      local rowOff = y * w
      for x = minX, maxX do
        local idx = rowOff + x
        if alphaGrid[idx] == 255 then
          local k = rampGrid[idx] .. ":" .. tostring(stepGrid[idx])
          if not seen[k] then seen[k] = true; uniqueCount = uniqueCount + 1 end
        end
      end
    end
    if uniqueCount < 20 then
      local enrich = {}
      for idx = 0, w * h - 1 do enrich[idx] = stepGrid[idx] end
      for y = minY, maxY do
        local rowOff = y * w
        local ny = (y - cy) / halfH
        for x = minX, maxX do
          local idx = rowOff + x
          if alphaGrid[idx] == 255 and rampGrid[idx] ~= "OUTLINE" then
            local rName = rampGrid[idx]
            local sIdx = stepGrid[idx]
            local maxStep = (rName == "IRON" and sIdx <= 8) and 8 or #RAMPS[rName]
            local nx = (x - cx) / halfW
            local lTL = (pixelLumAt(x - 1, y) + pixelLumAt(x, y - 1)) * 0.5
            local lBR = (pixelLumAt(x + 1, y) + pixelLumAt(x, y + 1)) * 0.5
            local selfL = pixelLumAt(x, y)
            if nx < 0.15 and ny < 0.15 and (lTL < selfL - 0.02 or (nx < -0.15 and ny < -0.15)) and sIdx >= 2 then
              enrich[idx] = clamp(sIdx + 1, 1, maxStep)
            elseif nx > 0.12 and ny > 0.05 and (lBR < selfL - 0.02 or nx > 0.25) and sIdx >= 2 then
              enrich[idx] = clamp(sIdx - 1, 1, maxStep)
            end
          end
        end
      end
      stepGrid = enrich
    end
  end

  -- Pass 3: Forged steel pixel texture for faceted-sword-b (breaks smooth Lua vector gradient)
  if isFacetedSwordB then
    -- Find blade region (STEEL pixels) and sculpt crisp left-lit bevel facet + forged micro-notches
    local bMinX, bMaxX, bMinY, bMaxY = w, -1, h, -1
    for y = minY, maxY do
      for x = minX, maxX do
        local idx = y * w + x
        if alphaGrid[idx] == 255 and rampGrid[idx] == "STEEL" then
          if x < bMinX then bMinX = x end
          if x > bMaxX then bMaxX = x end
          if y < bMinY then bMinY = y end
          if y > bMaxY then bMaxY = y end
        end
      end
    end
    if bMaxX >= bMinX then
      local midX = math.floor((bMinX + bMaxX) * 0.5)
      local bH = math.max(1, bMaxY - bMinY)
      for y = bMinY, bMaxY do
        local relY = (y - bMinY) / bH
        for x = bMinX, bMaxX do
          local idx = y * w + x
          if alphaGrid[idx] == 255 and rampGrid[idx] == "STEEL" then
            if isWeapon then
              -- Crisp vertical sword icon: left facet catches top-left light, right facet shaded, subtle center ridge
              if x < midX then
                stepGrid[idx] = (relY < 0.35) and 5 or ((relY < 0.72) and 4 or 3)
              elseif x == midX then
                stepGrid[idx] = (relY < 0.55) and 4 or 2
              else
                stepGrid[idx] = (relY < 0.30) and 3 or ((relY < 0.70) and 2 or 1)
              end
              -- 3 crisp forged micro-wear notches & specular cluster along blade
              if (y == bMinY + math.floor(bH * 0.26) and x == midX + 1)
                 or (y == bMinY + math.floor(bH * 0.54) and x == midX - 1)
                 or (y == bMinY + math.floor(bH * 0.74) and x == midX + 1) then
                stepGrid[idx] = 1
              elseif (y == bMinY + math.floor(bH * 0.27) and x == midX - 1)
                 or (y == bMinY + math.floor(bH * 0.53) and x == midX - 2) then
                stepGrid[idx] = 5
              end
            else
              -- Armed swing frame: break long flat smooth STEEL gradients with subtle forged facet cluster
              if ((x + y * 2) % 7 == 0) and stepGrid[idx] >= 4 then
                stepGrid[idx] = stepGrid[idx] - 1
              elseif ((x * 3 + y) % 11 == 0) and stepGrid[idx] == 2 then
                stepGrid[idx] = 3
              end
            end
          end
        end
      end
    end
  end

  -- Pass 4: Close outer silhouette in canonical #0C0F12 (100% darkBorder >= 95%, 0 brightBorderPx)
  -- Step 4A: On weapon icons OR bright metal blade edges (lum >= 0.26), add 1px #0C0F12 OUTSIDE
  -- when strictly within safe bounds (never violating groundY!).
  local maxAllowedY = targetGroundY or (h - 2)
  local minAllowedY = isWeapon and 1 or math.max(0, minY - 1)
  local addOutline = {}

  for y = minY, maxY do
    local rowOff = y * w
    for x = minX, maxX do
      local idx = rowOff + x
      if alphaGrid[idx] == 255 and rampGrid[idx] ~= "OUTLINE" then
        local r, g, b = swatchColor(rampGrid[idx], stepGrid[idx])
        local pl = lum(r, g, b)
        local shouldExpand = isWeapon or (pl >= 0.26)
        if shouldExpand then
          local nbs = { { x - 1, y }, { x + 1, y }, { x, y - 1 }, { x, y + 1 } }
          local hasTrans = false
          local canExpandAll = true
          for i = 1, 4 do
            local nx, ny = nbs[i][1], nbs[i][2]
            if not isOpaque(nx, ny) then
              hasTrans = true
              if nx < 1 or nx > w - 2 or ny < minAllowedY or ny > maxAllowedY then
                canExpandAll = false
              end
            end
          end
          if hasTrans and canExpandAll then
            for i = 1, 4 do
              local nx, ny = nbs[i][1], nbs[i][2]
              if not isOpaque(nx, ny) then
                addOutline[ny * w + nx] = true
              end
            end
          end
        end
      end
    end
  end

  for idx, _ in pairs(addOutline) do
    alphaGrid[idx] = 255
    rampGrid[idx] = "OUTLINE"
    stepGrid[idx] = 1
  end

  -- Step 4B: Final in-place safety closure — ANY remaining 4-connected opaque boundary pixel with lum > 0.10
  -- snaps cleanly to #0C0F12 so darkBorder == 100% and brightBorderPx == 0, preserving exact groundY!
  for y = 0, h - 1 do
    local rowOff = y * w
    for x = 0, w - 1 do
      local idx = rowOff + x
      if alphaGrid[idx] == 255 and rampGrid[idx] ~= "OUTLINE" then
        if (not isOpaque(x - 1, y)) or (not isOpaque(x + 1, y)) or (not isOpaque(x, y - 1)) or (not isOpaque(x, y + 1)) then
          local r, g, b = swatchColor(rampGrid[idx], stepGrid[idx])
          if lum(r, g, b) > 0.10 then
            rampGrid[idx] = "OUTLINE"
            stepGrid[idx] = 1
          end
        end
      end
    end
  end

  -- Pass 5: Write calibrated pixels back to Aseprite Image
  for y = 0, h - 1 do
    local rowOff = y * w
    for x = 0, w - 1 do
      local idx = rowOff + x
      if alphaGrid[idx] == 0 then
        img:drawPixel(x, y, packRgba(0, 0, 0, 0))
      else
        local r, g, b = swatchColor(rampGrid[idx], stepGrid[idx])
        img:drawPixel(x, y, packRgba(r, g, b, 255))
      end
    end
  end
end

-- Helper: build multi-frame Aseprite master for one clip and export all PNG frames
local function processClip(folder, prefix, dir, frameCount, opts)
  ensureDir(MASTER_ROOT .. "/" .. folder)
  ensureDir(DIST_ROOT .. "/" .. folder)

  local firstPath = string.format("%s/%s/%s_%s_00.png", SRC_ROOT, folder, prefix, dir)
  local baseSpr = app.open(firstPath)
  if not baseSpr then
    error("Failed to open " .. firstPath)
  end

  local w = baseSpr.width
  local h = baseSpr.height
  local targetGroundY = (h == 256) and 190 or 126

  local masterSpr = Sprite(w, h, ColorMode.RGB)
  masterSpr.layers[1].name = "OrcWarrior"
  baseSpr:close()

  for i = 0, frameCount - 1 do
    local fIdx = i + 1
    if fIdx > 1 then
      masterSpr:newEmptyFrame(fIdx)
    end
    local srcPath = string.format("%s/%s/%s_%s_%02d.png", SRC_ROOT, folder, prefix, dir, i)
    local tmpSpr = app.open(srcPath)
    if not tmpSpr then
      error("Failed to open frame " .. srcPath)
    end
    local srcImg = tmpSpr.cels[1].image:clone()
    tmpSpr:close()

    calibrateFrame(srcImg, {
      allowCoolSteel = opts.allowCoolSteel,
      dir = dir,
      isWeapon = false,
      isFacetedSwordB = opts.isFacetedSwordB,
      clipName = folder,
      targetGroundY = targetGroundY,
    })

    masterSpr:newCel(masterSpr.layers[1], fIdx, srcImg, Point(0, 0))

    -- Export individual PNG via Aseprite
    local outPng = string.format("%s/%s/%s_%s_%02d.png", DIST_ROOT, folder, prefix, dir, i)
    local exportSpr = Sprite(w, h, ColorMode.RGB)
    exportSpr:newCel(exportSpr.layers[1], 1, srcImg:clone(), Point(0, 0))
    exportSpr:saveCopyAs(outPng)
    exportSpr:close()
  end

  local masterPath = string.format("%s/%s/%s_%s.aseprite", MASTER_ROOT, folder, prefix, dir)
  masterSpr:saveAs(masterPath)
  masterSpr:close()
end

-- Helper: process standalone 96x96 weapon icon
local function processWeapon(fileName, opts)
  ensureDir(MASTER_ROOT .. "/Weapons")
  ensureDir(DIST_ROOT .. "/Weapons")

  local srcPath = SRC_ROOT .. "/Weapons/" .. fileName .. ".png"
  local spr = app.open(srcPath)
  if not spr then
    error("Failed to open weapon " .. srcPath)
  end
  local img = spr.cels[1].image:clone()
  local w, h = spr.width, spr.height
  spr:close()

  calibrateFrame(img, {
    allowCoolSteel = opts.allowCoolSteel,
    dir = "weapon",
    isWeapon = true,
    isFacetedSwordB = opts.isFacetedSwordB,
    clipName = "Weapons",
    targetGroundY = nil,
  })

  local masterSpr = Sprite(w, h, ColorMode.RGB)
  masterSpr.layers[1].name = fileName
  masterSpr:newCel(masterSpr.layers[1], 1, img, Point(0, 0))
  masterSpr:saveAs(MASTER_ROOT .. "/Weapons/" .. fileName .. ".aseprite")
  masterSpr:saveCopyAs(DIST_ROOT .. "/Weapons/" .. fileName .. ".png")
  masterSpr:close()
end

-- Run all 32 clips + 3 weapons = 291 PNGs + 35 editable .aseprite masters
local DIRS = { "front_r", "front_l", "back_r", "back_l" }

for _, d in ipairs(DIRS) do
  processClip("Idle", "orc_idle", d, 5, { allowCoolSteel = false, isFacetedSwordB = false })
  local walkFrames = (d == "front_r" or d == "front_l") and 16 or 8
  processClip("Walk", "orc_walk", d, walkFrames, { allowCoolSteel = false, isFacetedSwordB = false })
  processClip("AttackUnarmed", "orc_unarmed", d, 5, { allowCoolSteel = false, isFacetedSwordB = false })
  processClip("Hit", "orc_hit", d, 5, { allowCoolSteel = false, isFacetedSwordB = false })
  processClip("Defeat", "orc_defeat", d, 5, { allowCoolSteel = false, isFacetedSwordB = false })
  processClip("AttackSwordA", "orc_sword_a", d, 14, { allowCoolSteel = false, isFacetedSwordB = false })
  processClip("AttackSwordB", "orc_sword_b", d, 14, { allowCoolSteel = true, isFacetedSwordB = true })
  processClip("AttackAxe", "orc_axe", d, 12, { allowCoolSteel = true, isFacetedSwordB = false })
end

processWeapon("recruit-sword", { allowCoolSteel = false, isFacetedSwordB = false })
processWeapon("faceted-sword-b", { allowCoolSteel = true, isFacetedSwordB = true })
processWeapon("militia-axe", { allowCoolSteel = true, isFacetedSwordB = false })

print("UNIFY_ORC_WARRIOR_V11_DONE")
