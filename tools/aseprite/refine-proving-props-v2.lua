-- refine-proving-props-v2.lua
-- Refinamento cirurgico no Aseprite dos 2 props de Proving Grounds usando config/master-materials.gpl:
-- 1) prop_war_banner (64x96): restaura madeira do mastro + ponteira de aco forjado + tecido bordo + contorno #0C0F12.
-- 2) prop_fire_brazier (64x64): bacia limpa sem serrilhado, pes curvados solidos, brasas ricas e chama organica 3 pontas em PPU 100 (~87 px/u).

local SRC_DIR = "Assets/Art/Environment/ProvingGrounds/Source"
local OUT_DIR = "Assets/Resources/Environment/ProvingGrounds"

local INK = app.pixelColor.rgba(12, 15, 18, 255)
local function lumOf(r, g, b) return (0.2126*r + 0.7152*g + 0.0722*b)/255 end

local function applyCanonicalOutline(img)
  local w, h = img.width, img.height
  local out = img:clone()
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      local px = out:getPixel(x, y)
      if app.pixelColor.rgbaA(px) < 128 then out:drawPixel(x, y, 0)
      else out:drawPixel(x, y, app.pixelColor.rgba(app.pixelColor.rgbaR(px), app.pixelColor.rgbaG(px), app.pixelColor.rgbaB(px), 255)) end
    end
  end
  local src = out:clone()
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      if app.pixelColor.rgbaA(src:getPixel(x, y)) == 0 then
        for _, d in ipairs({{-1,0},{1,0},{0,-1},{0,1}}) do
          local nx, ny = x + d[1], y + d[2]
          if nx >= 0 and nx < w and ny >= 0 and ny < h then
            local npx = src:getPixel(nx, ny)
            if app.pixelColor.rgbaA(npx) > 0 and lumOf(app.pixelColor.rgbaR(npx), app.pixelColor.rgbaG(npx), app.pixelColor.rgbaB(npx)) > 0.08 then
              out:drawPixel(x, y, INK); break
            end
          end
        end
      end
    end
  end
  local src2 = out:clone()
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      local px = src2:getPixel(x, y)
      if app.pixelColor.rgbaA(px) > 0 then
        local isEdge = false
        for _, d in ipairs({{-1,0},{1,0},{0,-1},{0,1}}) do
          local nx, ny = x + d[1], y + d[2]
          if nx < 0 or nx >= w or ny < 0 or ny >= h or app.pixelColor.rgbaA(src2:getPixel(nx, ny)) == 0 then isEdge = true; break end
        end
        if isEdge and lumOf(app.pixelColor.rgbaR(px), app.pixelColor.rgbaG(px), app.pixelColor.rgbaB(px)) > 0.08 then
          out:drawPixel(x, y, INK)
        end
      end
    end
  end
  return out
end

-- Paleta mestre TacticsRPG (master-materials.gpl)
local WOOD = {
  app.pixelColor.rgba(49, 32, 25, 255),
  app.pixelColor.rgba(57, 42, 32, 255),
  app.pixelColor.rgba(83, 54, 34, 255),
  app.pixelColor.rgba(116, 80, 45, 255),
}
local STEEL = {
  app.pixelColor.rgba(37, 43, 47, 255),
  app.pixelColor.rgba(83, 85, 88, 255),
  app.pixelColor.rgba(117, 118, 120, 255),
  app.pixelColor.rgba(141, 142, 143, 255),
  app.pixelColor.rgba(176, 178, 180, 255),
}
local CLOTH = {
  app.pixelColor.rgba(36, 12, 22, 255),
  app.pixelColor.rgba(51, 19, 28, 255),
  app.pixelColor.rgba(72, 33, 38, 255),
  app.pixelColor.rgba(93, 46, 44, 255),
  app.pixelColor.rgba(118, 60, 56, 255),
}

local function mapToRamp(lum, ramp, lo, hi)
  local t = (lum - lo) / math.max(0.001, hi - lo)
  if t < 0 then t = 0 elseif t > 1 then t = 1 end
  local idx = math.floor(t * (#ramp - 1) + 0.5) + 1
  return ramp[idx]
end

-- 1. REFINO DE MATERIAIS EM prop_war_banner (64x96)
do
  local p = SRC_DIR .. "/prop_war_banner.aseprite"
  local spr = app.open(p)
  local cel = spr.layers[1]:cel(1)
  local img = cel.image:clone()
  local w, h = img.width, img.height

  -- Localizar bbox atual para separar mastro esquerdo (wood), suporte metalico topo-esquerdo (steel),
  -- ponta direita da barra (wood) e estandarte (cloth bordo)
  local minX, maxX, minY, maxY = w, -1, h, -1
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      if app.pixelColor.rgbaA(img:getPixel(x, y)) > 0 then
        if x < minX then minX = x end
        if x > maxX then maxX = x end
        if y < minY then minY = y end
        if y > maxY then maxY = y end
      end
    end
  end

  for y = minY, maxY do
    for x = minX, maxX do
      local px = img:getPixel(x, y)
      if app.pixelColor.rgbaA(px) > 0 then
        local r, g, b = app.pixelColor.rgbaR(px), app.pixelColor.rgbaG(px), app.pixelColor.rgbaB(px)
        local l = lumOf(r, g, b)
        if l > 0.07 then
          local rx = x - minX
          local ry = y - minY
          if rx <= 11 and ry <= 14 then
            -- Suporte de ferro forjado no topo do mastro (iluminado topo-esquerda)
            local boost = rx <= 6 and 0.08 or 0.0
            img:drawPixel(x, y, mapToRamp(l + boost, STEEL, 0.12, 0.34))
          elseif rx <= 11 then
            -- Mastro vertical de madeira
            local boost = rx <= 6 and 0.05 or -0.02
            img:drawPixel(x, y, mapToRamp(l + boost, WOOD, 0.12, 0.30))
          elseif rx >= (maxX - minX - 8) and ry <= 17 then
            -- Remate de madeira na ponta direita da travessa
            img:drawPixel(x, y, mapToRamp(l, WOOD, 0.12, 0.30))
          elseif rx <= 14 and ry <= 16 then
            -- Trava da travessa de madeira
            img:drawPixel(x, y, mapToRamp(l, WOOD, 0.12, 0.30))
          else
            -- Tecido bordo do estandarte (com dobra e luz topo-esquerda)
            local relY = ry / math.max(1, maxY - minY)
            local relX = rx / math.max(1, maxX - minX)
            local boost = (1 - relY) * 0.05 + (1 - relX) * 0.03 - 0.02
            img:drawPixel(x, y, mapToRamp(l + boost, CLOTH, 0.13, 0.31))
          end
        end
      end
    end
  end

  img = applyCanonicalOutline(img)
  cel.image = img
  spr:saveAs(p)
  spr:saveCopyAs(OUT_DIR .. "/prop_war_banner.png")
  spr:close()
end

-- 2. REFINO ARTISTICO DE prop_fire_brazier (64x64, PPU 100 / ~87 px/u)
do
  local p = SRC_DIR .. "/prop_fire_brazier.aseprite"
  local spr = app.open(p)
  local cel = spr.layers[1]:cel(1)
  local img = Image(64, 64, ColorMode.RGB)

  local C_FE1    = app.pixelColor.rgba(20, 20, 26, 255)
  local C_FE2    = app.pixelColor.rgba(33, 34, 40, 255)
  local C_FE3    = app.pixelColor.rgba(49, 51, 55, 255)
  local C_FE4    = app.pixelColor.rgba(74, 76, 80, 255)
  local C_FE5    = app.pixelColor.rgba(117, 118, 120, 255)
  local C_COAL   = app.pixelColor.rgba(29, 25, 25, 255)
  local C_EMBER1 = app.pixelColor.rgba(116, 40, 22, 255)
  local C_EMBER2 = app.pixelColor.rgba(176, 72, 28, 255)
  local C_FIRE1  = app.pixelColor.rgba(216, 114, 34, 255)
  local C_FIRE2  = app.pixelColor.rgba(238, 168, 52, 255)
  local C_FIRE3  = app.pixelColor.rgba(248, 214, 112, 255)

  local function fillEllipse(cx, cy, rx, ry, col)
    for y = math.floor(cy - ry), math.ceil(cy + ry) do
      for x = math.floor(cx - rx), math.ceil(cx + rx) do
        local nx = (x - cx) / rx
        local ny = (y - cy) / ry
        if nx*nx + ny*ny <= 1.0 and x >= 2 and x < 62 and y >= 2 and y < 62 then
          img:drawPixel(x, y, col)
        end
      end
    end
  end

  -- 3 pes forjados com base arredondada (sem blocos quadrados duros)
  -- Pe esquerdo (x=19..24, y=50..59)
  fillEllipse(21.5, 56.5, 3.2, 2.6, C_FE2)
  fillEllipse(21.0, 55.5, 2.2, 1.8, C_FE3)
  for y = 50, 55 do for x = 20, 23 do img:drawPixel(x, y, x <= 21 and C_FE4 or C_FE2) end end
  -- Pe central frontal (x=29..35, y=51..60)
  fillEllipse(32.0, 57.5, 3.4, 2.6, C_FE2)
  fillEllipse(31.5, 56.5, 2.3, 1.8, C_FE3)
  for y = 51, 56 do for x = 30, 34 do img:drawPixel(x, y, x <= 31 and C_FE4 or (x == 32 and C_FE3 or C_FE1)) end end
  -- Pe direito (sombra, x=40..45, y=50..59)
  fillEllipse(42.5, 56.5, 3.2, 2.6, C_FE1)
  fillEllipse(42.0, 55.5, 2.0, 1.6, C_FE2)
  for y = 50, 55 do for x = 41, 44 do img:drawPixel(x, y, x <= 42 and C_FE2 or C_FE1) end end

  -- Bacia limpa sem serrilhado (x=15..49, y=35..53)
  fillEllipse(32, 46.5, 15.5, 7.2, C_FE1)
  fillEllipse(31, 45.5, 14.5, 6.4, C_FE2)
  fillEllipse(30, 44.0, 13.0, 5.2, C_FE3)
  -- Aro metalico continuo (borda mais larga e suave)
  fillEllipse(32, 42.0, 17.0, 5.2, C_FE2)
  fillEllipse(31, 41.2, 16.0, 4.6, C_FE3)
  -- Borda superior 3/4 elevado (35-40 deg)
  fillEllipse(32, 39.2, 16.5, 5.4, C_FE3)
  fillEllipse(30, 38.2, 13.5, 4.4, C_FE4)
  -- Highlight topo-esquerda no aro
  for x = 16, 30 do
    for y = 34, 41 do
      local nx = (x - 32) / 16.2
      local ny = (y - 39.2) / 5.2
      local d = nx*nx + ny*ny
      if d <= 1.0 and d >= 0.72 then img:drawPixel(x, y, C_FE5) end
    end
  end
  -- Interior de carvao
  fillEllipse(32, 39.8, 13.5, 4.0, C_COAL)
  -- Linha interna escura sob o aro para dar volume
  for x = 18, 46 do
    local dy = math.floor(math.sqrt(math.max(0, 1 - ((x-32)/16.5)^2)) * 4.8)
    img:drawPixel(x, 42 + dy, C_FE1)
  end
  -- Rebites metalicos
  for _, rx in ipairs({20, 26, 32, 38, 44}) do
    img:drawPixel(rx, 45, rx <= 32 and C_FE5 or C_FE3)
    img:drawPixel(rx, 46, C_FE1)
  end

  -- Leito de brasas quentes (clusters 2x2 e 3x2)
  local emberClusters = {
    {21, 39, C_EMBER2}, {22, 39, C_FIRE1}, {23, 39, C_EMBER1}, {22, 40, C_FIRE2}, {21, 40, C_EMBER1},
    {25, 41, C_EMBER2}, {26, 41, C_FIRE2}, {27, 41, C_FIRE1},  {26, 42, C_EMBER2},
    {36, 41, C_FIRE1},  {37, 41, C_FIRE2}, {38, 41, C_EMBER2}, {37, 42, C_EMBER1},
    {40, 39, C_EMBER2}, {41, 39, C_FIRE1}, {42, 39, C_EMBER1}, {41, 40, C_EMBER2},
  }
  for _, e in ipairs(emberClusters) do img:drawPixel(e[1], e[2], e[3]) end

  -- Chama organica de 3 pontas assimetricas (ponta principal levemente a esquerda + lingua secundaria esquerda + lingua direita menor)
  local flameRows = {
    {41, 27, 36, 28, 35, 30, 33},
    {40, 26, 37, 27, 35, 29, 34},
    {39, 25, 37, 27, 35, 29, 33},
    {38, 25, 37, 26, 34, 28, 33},
    {37, 24, 36, 26, 34, 28, 32},
    {36, 24, 36, 26, 33, 28, 32},
    {35, 25, 36, 27, 33, 29, 31},
    {34, 26, 35, 27, 32, 29, 31},
    {33, 26, 34, 28, 32, 29, 31},
    {32, 27, 34, 28, 32, 29, 31},
    {31, 27, 33, 28, 31, 29, 30},
    {30, 27, 33, 29, 31, 29, 30},
    {29, 28, 32, 29, 31, 30, 30},
    {28, 28, 32, 29, 31, nil, nil},
    {27, 29, 32, 30, 31, nil, nil},
    {26, 29, 31, 30, 30, nil, nil},
    {25, 29, 31, nil, nil, nil, nil},
    {24, 29, 30, nil, nil, nil, nil},
    {23, 29, 29, nil, nil, nil, nil},
  }
  for _, row in ipairs(flameRows) do
    local y, xs, xe, cs, ce, hs, he = row[1], row[2], row[3], row[4], row[5], row[6], row[7]
    for x = xs, xe do
      local col = C_EMBER2
      if x > xs and x < xe then col = C_FIRE1 end
      if cs and x >= cs and x <= ce then col = C_FIRE2 end
      if hs and x >= hs and x <= he then col = C_FIRE3 end
      img:drawPixel(x, y, col)
    end
  end
  -- Lingua flamejante esquerda (organica, conectada)
  for _, pt in ipairs({
    {24,35,C_EMBER2},{24,34,C_EMBER2},{25,34,C_FIRE1},{25,33,C_FIRE1},{24,33,C_EMBER2},
    {25,32,C_EMBER2},{26,32,C_FIRE1},{25,31,C_EMBER2},{26,31,C_EMBER2}
  }) do img:drawPixel(pt[1], pt[2], pt[3]) end
  -- Lingua flamejante direita menor (assimetria natural)
  for _, pt in ipairs({
    {36,34,C_FIRE1},{37,35,C_EMBER2},{37,34,C_EMBER2},{36,33,C_EMBER2},{35,32,C_FIRE1},{36,32,C_EMBER2}
  }) do img:drawPixel(pt[1], pt[2], pt[3]) end

  img = applyCanonicalOutline(img)
  cel.image = img
  spr:saveAs(p)
  spr:saveCopyAs(OUT_DIR .. "/prop_fire_brazier.png")
  spr:close()
end
