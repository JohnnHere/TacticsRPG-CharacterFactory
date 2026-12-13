-- unify-proving-grounds-v2.lua
-- Autoria programatica registrada no Aseprite (Ondas 2 e 3 — VISUAL_GUARDRAILS.md).
-- Calibra os 16 tiles 64x64 de Proving Grounds para a banda BG (avgLum 0.22-0.48, p90<=0.58, avgSat<=0.34, <=24 cores)
-- e corrige os props billboard (prop_war_banner e prop_fire_brazier) para PPU 100 / ~87 px/u, contorno #0C0F12 e 0 speckles.
-- Executar com WorkingDirectory na raiz de TacticsRPG.

local SRC_DIR = "Assets/Art/Environment/ProvingGrounds/Source"
local OUT_DIR = "Assets/Resources/Environment/ProvingGrounds"

local function clamp(v, lo, hi)
  if v < lo then return lo end
  if v > hi then return hi end
  return v
end

local function clampByte(v)
  return math.floor(clamp(v + 0.5, 0, 255))
end

local function rgbToHsv(r, g, b)
  r, g, b = r / 255, g / 255, b / 255
  local mx = math.max(r, g, b)
  local mn = math.min(r, g, b)
  local d = mx - mn
  local h = 0
  if d > 0 then
    if mx == r then h = ((g - b) / d) % 6
    elseif mx == g then h = (b - r) / d + 2
    else h = (r - g) / d + 4 end
    h = h * 60
    if h < 0 then h = h + 360 end
  end
  local s = mx == 0 and 0 or (d / mx)
  return h, s, mx
end

local function hsvToRgb(h, s, v)
  local c = v * s
  local x = c * (1 - math.abs(((h / 60) % 2) - 1))
  local m = v - c
  local r1, g1, b1 = 0, 0, 0
  if h < 60 then r1, g1, b1 = c, x, 0
  elseif h < 120 then r1, g1, b1 = x, c, 0
  elseif h < 180 then r1, g1, b1 = 0, c, x
  elseif h < 240 then r1, g1, b1 = 0, x, c
  elseif h < 300 then r1, g1, b1 = x, 0, c
  else r1, g1, b1 = c, 0, x end
  return clampByte((r1 + m) * 255), clampByte((g1 + m) * 255), clampByte((b1 + m) * 255)
end

local function lumOf(r, g, b)
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255
end

local function quantizeRegion(img, x0, y0, w, h, maxColors)
  local counts = {}
  local list = {}
  for y = y0, y0 + h - 1 do
    for x = x0, x0 + w - 1 do
      local px = img:getPixel(x, y)
      local a = app.pixelColor.rgbaA(px)
      if a > 0 then
        local r = app.pixelColor.rgbaR(px)
        local g = app.pixelColor.rgbaG(px)
        local b = app.pixelColor.rgbaB(px)
        local key = r * 65536 + g * 256 + b
        if not counts[key] then
          counts[key] = { r = r, g = g, b = b, n = 0 }
          table.insert(list, counts[key])
        end
        counts[key].n = counts[key].n + 1
      end
    end
  end
  if #list <= maxColors then return end
  table.sort(list, function(a, b) return a.n > b.n end)
  local keep = {}
  for i = 1, maxColors do keep[i] = list[i] end
  for y = y0, y0 + h - 1 do
    for x = x0, x0 + w - 1 do
      local px = img:getPixel(x, y)
      local a = app.pixelColor.rgbaA(px)
      if a > 0 then
        local r = app.pixelColor.rgbaR(px)
        local g = app.pixelColor.rgbaG(px)
        local b = app.pixelColor.rgbaB(px)
        local best, bestD = keep[1], 1e12
        for i = 1, #keep do
          local k = keep[i]
          local d = (r - k.r)^2 + (g - k.g)^2 + (b - k.b)^2
          if d < bestD then bestD = d; best = k end
        end
        img:drawPixel(x, y, app.pixelColor.rgba(best.r, best.g, best.b, 255))
      end
    end
  end
end

-- 1. CALIBRACAO DOS 16 TILES 64x64 DO PROVING GROUNDS
local tileMap = {
  { col = 0, row = 0, name = "tile_grass_a",     mode = "grass" },
  { col = 1, row = 0, name = "tile_grass_b",     mode = "grass" },
  { col = 2, row = 0, name = "tile_courtyard_a", mode = "keep" },
  { col = 3, row = 0, name = "tile_courtyard_b", mode = "keep" },
  { col = 0, row = 1, name = "tile_cliff_a",     mode = "keep" },
  { col = 1, row = 1, name = "tile_cliff_b",     mode = "keep" },
  { col = 2, row = 1, name = "tile_mud_a",       mode = "mud" },
  { col = 3, row = 1, name = "tile_mud_b",       mode = "mud" },
  { col = 0, row = 2, name = "tile_water_a",     mode = "water" },
  { col = 1, row = 2, name = "tile_water_b",     mode = "water" },
  { col = 2, row = 2, name = "tile_cover_a",     mode = "cover" },
  { col = 3, row = 2, name = "tile_cover_b",     mode = "cover" },
  { col = 0, row = 3, name = "tile_ice_a",       mode = "ice" },
  { col = 1, row = 3, name = "tile_ice_b",       mode = "ice" },
  { col = 2, row = 3, name = "tile_fire_a",      mode = "fire" },
  { col = 3, row = 3, name = "tile_fire_b",      mode = "fire" },
}

local masterPath = SRC_DIR .. "/proving_grounds_tiles_master.aseprite"
local tilesSpr = app.open(masterPath)
local tilesCel = tilesSpr.layers[1]:cel(1)
local tilesImg = tilesCel.image:clone()

for _, t in ipairs(tileMap) do
  local x0, y0 = t.col * 64, t.row * 64
  if t.mode ~= "keep" then
    for y = y0, y0 + 63 do
      for x = x0, x0 + 63 do
        local px = tilesImg:getPixel(x, y)
        local r = app.pixelColor.rgbaR(px)
        local g = app.pixelColor.rgbaG(px)
        local b = app.pixelColor.rgbaB(px)
        local h, s, v = rgbToHsv(r, g, b)

        if t.mode == "grass" then
          -- Reduzir saturacao mantendo verde musgo medieval sobrio (avgSat <= 0.30)
          s = s * 0.72
          v = clamp(v * 0.96, 0.22, 0.56)
          r, g, b = hsvToRgb(h, s, v)
        elseif t.mode == "mud" then
          -- Elevar valor base da lama (avgLum ~0.25) para silhuetas escuras nao sumirem
          s = s * 0.85
          v = clamp(v * 1.15 + 0.135, 0.20, 0.46)
          r, g, b = hsvToRgb(h, s, v)
        elseif t.mode == "water" then
          -- Elevar azul profundo (avgLum ~0.25) e conter saturacao (<=0.30)
          s = s * 0.84
          v = clamp(v * 1.08 + 0.085, 0.22, 0.46)
          r, g, b = hsvToRgb(h, s, v)
        elseif t.mode == "cover" then
          -- Elevar pedra escura da praca de cobertura para avgLum ~0.25
          s = s * 0.92
          v = clamp(v * 1.06 + 0.055, 0.16, 0.46)
          r, g, b = hsvToRgb(h, s, v)
        elseif t.mode == "ice" then
          -- Baixar gelo estourado (0.73 -> ~0.44, p90 <= 0.55) preservando brilho glacial nitido
          s = clamp(s * 0.92, 0, 0.32)
          v = clamp(v * 0.58 + 0.02, 0.28, 0.57)
          r, g, b = hsvToRgb(h, s, v)
        elseif t.mode == "fire" then
          -- Elevar basalto (avgLum ~0.25) preservando fissuras de brasa laranja
          local isLava = (r > 130 and r > g * 1.35 and s > 0.45)
          if isLava then
            v = clamp(v * 0.90, 0.35, 0.82)
            r, g, b = hsvToRgb(h, s, v)
          else
            s = s * 0.88
            v = clamp(v * 1.12 + 0.095, 0.18, 0.44)
            r, g, b = hsvToRgb(h, s, v)
          end
        end
        tilesImg:drawPixel(x, y, app.pixelColor.rgba(r, g, b, 255))
      end
    end
    quantizeRegion(tilesImg, x0, y0, 64, 64, 22)
  end
end

tilesCel.image = tilesImg
tilesSpr:saveAs(masterPath)
tilesSpr:saveCopyAs(SRC_DIR .. "/proving_grounds_tiles_preview.png")

-- Exportar os 16 PNGs individuais 64x64 RGBA opacos
for _, t in ipairs(tileMap) do
  local tileSpr = Sprite(64, 64, ColorMode.RGB)
  local tileImg = tileSpr.cels[1].image
  local x0, y0 = t.col * 64, t.row * 64
  for y = 0, 63 do
    for x = 0, 63 do
      tileImg:drawPixel(x, y, tilesImg:getPixel(x0 + x, y0 + y))
    end
  end
  tileSpr:saveCopyAs(OUT_DIR .. "/" .. t.name .. ".png")
  tileSpr:close()
end
tilesSpr:close()

-- Helper de contorno externo 1px em #0C0F12 (sem sobrescrever interior; expande/fecha pixels de borda)
local INK = app.pixelColor.rgba(12, 15, 18, 255)
local function applyCanonicalOutline(img)
  local w, h = img.width, img.height
  local out = img:clone()
  -- 1) Binarizar alfa
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      local px = out:getPixel(x, y)
      local a = app.pixelColor.rgbaA(px)
      if a < 128 then
        out:drawPixel(x, y, 0)
      else
        out:drawPixel(x, y, app.pixelColor.rgba(app.pixelColor.rgbaR(px), app.pixelColor.rgbaG(px), app.pixelColor.rgbaB(px), 255))
      end
    end
  end
  -- 2) Fechar qualquer pixel de perimetro (4-vizinhanca tocando alfa=0) que nao seja escuro (lum > 0.08)
  --    expandindo 1px externo em INK quando houver espaco, ou escurecendo a borda externa para INK.
  local src = out:clone()
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      if app.pixelColor.rgbaA(src:getPixel(x, y)) == 0 then
        local touchesBody = false
        for _, d in ipairs({{-1,0},{1,0},{0,-1},{0,1}}) do
          local nx, ny = x + d[1], y + d[2]
          if nx >= 0 and nx < w and ny >= 0 and ny < h then
            local npx = src:getPixel(nx, ny)
            if app.pixelColor.rgbaA(npx) > 0 then
              local l = lumOf(app.pixelColor.rgbaR(npx), app.pixelColor.rgbaG(npx), app.pixelColor.rgbaB(npx))
              if l > 0.08 then touchesBody = true; break end
            end
          end
        end
        if touchesBody then
          out:drawPixel(x, y, INK)
        end
      end
    end
  end
  -- Garantir que pixels tocando borda do canvas ou qualquer perimetro remanescente fiquem escuros
  local src2 = out:clone()
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      local px = src2:getPixel(x, y)
      if app.pixelColor.rgbaA(px) > 0 then
        local isEdge = false
        for _, d in ipairs({{-1,0},{1,0},{0,-1},{0,1}}) do
          local nx, ny = x + d[1], y + d[2]
          if nx < 0 or nx >= w or ny < 0 or ny >= h or app.pixelColor.rgbaA(src2:getPixel(nx, ny)) == 0 then
            isEdge = true; break
          end
        end
        if isEdge then
          local l = lumOf(app.pixelColor.rgbaR(px), app.pixelColor.rgbaG(px), app.pixelColor.rgbaB(px))
          if l > 0.08 then
            out:drawPixel(x, y, INK)
          end
        end
      end
    end
  end
  return out
end

-- 2. RETOQUE CIRURGICO: prop_war_banner (64x96, sem grama na base, sem pixel solto, centralizado x=32, luz topo-esquerda, contorno #0C0F12)
do
  local p = SRC_DIR .. "/prop_war_banner.aseprite"
  local spr = app.open(p)
  local cel = spr.layers[1]:cel(1)
  local raw = cel.image:clone()
  local w, h = raw.width, raw.height

  -- 2a) Remover tufos de grama verde na base (y >= 72 onde verde domina) e o pixel solto a direita (x >= 20, y >= 78)
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      local px = raw:getPixel(x, y)
      if app.pixelColor.rgbaA(px) > 0 then
        local r, g, b = app.pixelColor.rgbaR(px), app.pixelColor.rgbaG(px), app.pixelColor.rgbaB(px)
        local isGrass = (y >= 74 and g >= r and g > b + 6)
        local isBaseGrass = (y >= 80 and (x < 7 or x > 14))
        if isGrass or isBaseGrass then
          raw:drawPixel(x, y, 0)
        end
      end
    end
  end

  -- 2b) Encontrar bbox limpo e centralizar horizontalmente com base em y = 90 (alinhado a pivot 0.04 -> ~92)
  local minX, maxX, minY, maxY = w, -1, h, -1
  for y = 0, h - 1 do
    for x = 0, w - 1 do
      if app.pixelColor.rgbaA(raw:getPixel(x, y)) > 0 then
        if x < minX then minX = x end
        if x > maxX then maxX = x end
        if y < minY then minY = y end
        if y > maxY then maxY = y end
      end
    end
  end

  local bw = maxX - minX + 1
  local bh = maxY - minY + 1
  local targetX = math.floor((w - bw) / 2)
  local targetY = 91 - bh
  local centered = Image(w, h, ColorMode.RGB)
  for y = minY, maxY do
    for x = minX, maxX do
      local px = raw:getPixel(x, y)
      if app.pixelColor.rgbaA(px) > 0 then
        local nx = targetX + (x - minX)
        local ny = targetY + (y - minY)
        if nx >= 1 and nx < w - 1 and ny >= 1 and ny < h - 1 then
          -- Reforcar gradiente sutil topo-esquerda (iluminacao canonica 45 deg)
          local r, g, b = app.pixelColor.rgbaR(px), app.pixelColor.rgbaG(px), app.pixelColor.rgbaB(px)
          local relY = (y - minY) / math.max(1, bh)
          local relX = (x - minX) / math.max(1, bw)
          local boost = 1.0 + (0.20 * (1 - relY)) + (0.10 * (1 - relX)) - 0.14
          r = clampByte(r * boost)
          g = clampByte(g * boost)
          b = clampByte(b * boost)
          centered:drawPixel(nx, ny, app.pixelColor.rgba(r, g, b, 255))
        end
      end
    end
  end

  local outlined = applyCanonicalOutline(centered)
  quantizeRegion(outlined, 0, 0, w, h, 24)
  -- Re-garantir contorno escuro apos quantizacao
  outlined = applyCanonicalOutline(outlined)

  cel.image = outlined
  spr:saveAs(p)
  spr:saveCopyAs(OUT_DIR .. "/prop_war_banner.png")
  spr:close()
end

-- 3. REAUTORIA LIMPA PARA PPU 100 (~87 px/u): prop_fire_brazier (64x64, corpo ~40x42 px no canvas nativo sem scale 0.52)
do
  local p = SRC_DIR .. "/prop_fire_brazier.aseprite"
  local spr = app.open(p)
  local cel = spr.layers[1]:cel(1)
  local img = Image(64, 64, ColorMode.RGB)

  -- Paleta mestre TacticsRPG (<= 16 cores)
  local C_INK    = app.pixelColor.rgba(12, 15, 18, 255)
  local C_FE1    = app.pixelColor.rgba(20, 20, 26, 255)   -- Dark Iron shadow
  local C_FE2    = app.pixelColor.rgba(33, 34, 40, 255)   -- Dark Iron low
  local C_FE3    = app.pixelColor.rgba(49, 51, 55, 255)   -- Dark Iron mid
  local C_FE4    = app.pixelColor.rgba(74, 76, 80, 255)   -- Dark Iron high
  local C_FE5    = app.pixelColor.rgba(117, 118, 120, 255)-- Forged Steel rim highlight (top-left)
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
        if nx*nx + ny*ny <= 1.0 and x >= 1 and x < 63 and y >= 1 and y < 63 then
          img:drawPixel(x, y, col)
        end
      end
    end
  end

  local function fillRect(x0, y0, x1, y1, col)
    for y = y0, y1 do
      for x = x0, x1 do
        if x >= 1 and x < 63 and y >= 1 and y < 63 then
          img:drawPixel(x, y, col)
        end
      end
    end
  end

  -- 3 pes forjados apoiados em y=59..60 (alinhados ao pivot 0.04 -> ~61)
  -- Pe esquerdo (iluminado topo-esquerda)
  fillRect(19, 50, 24, 58, C_FE2)
  fillRect(18, 55, 24, 59, C_FE3)
  fillRect(19, 51, 21, 56, C_FE4)
  -- Pe central frontal
  fillRect(29, 51, 35, 60, C_FE2)
  fillRect(30, 51, 32, 58, C_FE3)
  fillRect(30, 52, 31, 55, C_FE4)
  -- Pe direito (em sombra)
  fillRect(40, 50, 45, 58, C_FE1)
  fillRect(40, 55, 46, 59, C_FE2)

  -- Corpo da bacia de ferro forjado (x=15..49, y=35..54)
  fillEllipse(32, 46, 16, 8, C_FE1)
  fillEllipse(31, 45, 15, 7, C_FE2)
  fillEllipse(30, 43, 14, 6, C_FE3)
  -- Anel/cintura metalica da bacia com rebites
  fillEllipse(32, 43, 17, 5, C_FE2)
  fillEllipse(31, 42, 16, 4.5, C_FE3)
  -- Destaque topo-esquerda no aro
  for x = 16, 33 do
    for y = 37, 42 do
      local nx = (x - 32) / 16.5
      local ny = (y - 40) / 5.5
      if nx*nx + ny*ny <= 1.0 and nx*nx + ny*ny >= 0.55 then
        img:drawPixel(x, y, x < 26 and C_FE5 or C_FE4)
      end
    end
  end
  -- Borda superior da bacia (elipse 3/4 elevado 35-40 deg)
  fillEllipse(32, 39, 16, 5.5, C_FE3)
  fillEllipse(30, 38, 13, 4.5, C_FE4)
  fillEllipse(32, 40, 13.5, 4.2, C_COAL)
  -- Rebites no aro frontal
  for _, rx in ipairs({21, 27, 33, 39, 44}) do
    img:drawPixel(rx, 45, rx <= 33 and C_FE5 or C_FE3)
    img:drawPixel(rx, 46, C_FE1)
  end

  -- Brasas internas (clusters 2x2)
  local embers = {
    {22, 40, C_EMBER2}, {23, 40, C_FIRE1}, {22, 41, C_EMBER1},
    {26, 42, C_EMBER2}, {27, 42, C_FIRE2}, {27, 41, C_FIRE1},
    {35, 42, C_FIRE1},  {36, 42, C_EMBER2},{36, 41, C_EMBER1},
    {40, 40, C_EMBER2}, {41, 40, C_EMBER1},{39, 41, C_EMBER1},
  }
  for _, e in ipairs(embers) do img:drawPixel(e[1], e[2], e[3]) end

  -- Chama pixel-art nitida inclinada levemente com highlight topo-esquerda (y=19..41, x=25..38)
  local flameMask = {
    -- {y, xStart, xEnd, coreStart, coreEnd, hotStart, hotEnd}
    {41, 27, 36, 28, 35, 30, 33},
    {40, 26, 37, 28, 35, 29, 34},
    {39, 26, 37, 27, 35, 29, 33},
    {38, 26, 37, 27, 34, 29, 33},
    {37, 26, 36, 27, 34, 29, 32},
    {36, 26, 36, 27, 33, 29, 32},
    {35, 26, 35, 28, 33, 29, 32},
    {34, 27, 35, 28, 33, 29, 31},
    {33, 27, 35, 28, 32, 29, 31},
    {32, 27, 34, 28, 32, 29, 31},
    {31, 28, 34, 29, 32, 29, 31},
    {30, 28, 34, 29, 32, 30, 31},
    {29, 28, 33, 29, 32, 30, 31},
    {28, 29, 33, 30, 32, 30, 31},
    {27, 29, 33, 30, 31, 30, 30},
    {26, 29, 32, 30, 31, nil, nil},
    {25, 30, 32, 30, 31, nil, nil},
    {24, 30, 32, 30, 30, nil, nil},
    {23, 30, 31, nil, nil, nil, nil},
    {22, 31, 31, nil, nil, nil, nil},
  }
  for _, row in ipairs(flameMask) do
    local y, xs, xe, cs, ce, hs, he = row[1], row[2], row[3], row[4], row[5], row[6], row[7]
    for x = xs, xe do
      local col = C_EMBER2
      if x > xs and x < xe then col = C_FIRE1 end
      if cs and x >= cs and x <= ce then col = C_FIRE2 end
      if hs and x >= hs and x <= he then col = C_FIRE3 end
      img:drawPixel(x, y, col)
    end
  end
  -- Lingua lateral esquerda de chama (cluster limpo conectado, ajuda luz topo-esquerda)
  img:drawPixel(25, 34, C_EMBER2); img:drawPixel(25, 35, C_FIRE1); img:drawPixel(26, 33, C_FIRE1)
  img:drawPixel(26, 32, C_EMBER2); img:drawPixel(27, 31, C_FIRE1)

  -- Aplicar contorno canonico 1px em #0C0F12
  img = applyCanonicalOutline(img)

  cel.image = img
  spr:saveAs(p)
  spr:saveCopyAs(OUT_DIR .. "/prop_fire_brazier.png")
  spr:close()
end
