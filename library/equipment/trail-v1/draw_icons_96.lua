local dir = app.params.dir .. "/"
local P = app.pixelColor
local ink = P.rgba(0x0c, 0x0f, 0x12, 255)
local function c(n) return P.rgba((n >> 16) & 255, (n >> 8) & 255, n & 255, 255) end

-- Strictly V11 27-color GPL tones
local wood_hi  = c(0x866445)
local wood_mid = c(0x6b4e36)
local wood_sh  = c(0x523b2b)
local wood_dk  = c(0x3a2921)
local iron_hi  = c(0xa2a4a7)
local iron_mid = c(0x6f7175)
local iron_dk  = c(0x46494e)
local wine_hi  = c(0x7d403b)
local wine_mid = c(0x4b2226)
local wine_dk  = c(0x36171f)
local str_hi   = c(0x87898c)
local str_dk   = c(0x46494e)

local function addOutline(im)
  local orig = im:clone()
  local w, h = im.width, im.height
  for y = 1, h - 2 do
    for x = 1, w - 2 do
      if orig:getPixel(x, y) == 0 then
        for _, off in ipairs({{0,-1},{0,1},{-1,0},{1,0}}) do
          local v = orig:getPixel(x + off[1], y + off[2])
          if v ~= 0 and v ~= ink then
            im:drawPixel(x, y, ink)
            break
          end
        end
      end
    end
  end
end

-- 1) 96x96 Weapons/trail-bow-icon.aseprite (official 96x96 HUD & factory weapon icon)
do
  local s = Sprite(96, 96, ColorMode.RGB)
  s.layers[1].name = "weapon"
  local im = s.cels[1].image
  -- Bowstring (clean dark-outlined taut cord from top nock x=34,y=9 to bottom nock x=34,y=86)
  for y = 9, 86 do
    im:drawPixel(34, y, (y % 2 == 0) and str_hi or str_dk)
  end
  -- Recurve hunting bow stave
  for y = 7, 88 do
    local t = math.min(y - 7, 88 - y)
    local x = math.floor(34 + 23 * math.sin(t * math.pi / 81) - 3 * math.sin(t * math.pi / 20) + 0.5)
    local r = (t < 3) and 1 or ((t < 11) and 2 or 3)
    local ironBand = (t >= 6 and t <= 9) or (t >= 30 and t <= 33)
    local gripWrap = (t >= 34)
    for j = -r + 1, r - 1 do
      local col
      if ironBand then
        col = (j < 0) and iron_hi or ((j == 0) and iron_mid or iron_dk)
      elseif gripWrap then
        col = ((y + j) % 3 == 0) and wine_hi or ((j <= 0) and wine_mid or wine_dk)
      else
        col = (j < 0) and wood_hi or ((j == 0) and wood_mid or ((j == 1) and wood_sh or wood_dk))
      end
      im:drawPixel(x + j, y, col)
    end
    if r == 1 then im:drawPixel(x, y, wood_mid) end
  end
  addOutline(im)
  s:saveAs(dir .. "trail-bow-icon.aseprite")
  s:close()
  local r = app.open(dir .. "trail-bow-icon.aseprite")
  r:saveCopyAs(dir .. "trail-bow-icon.png")
  r:close()
end

-- 2) 96x96 Weapons/trail-arrow-icon.aseprite (diagonal 45-deg arrow icon, independent equipment asset)
do
  local s = Sprite(96, 96, ColorMode.RGB)
  s.layers[1].name = "weapon"
  local im = s.cels[1].image
  -- Diagonal shaft from bottom-left (20,75) to top-right (74,21)
  for i = 0, 52 do
    local x = 21 + i
    local y = 74 - i
    im:drawPixel(x, y, wood_hi)
    im:drawPixel(x + 1, y, wood_mid)
    im:drawPixel(x, y + 1, wood_sh)
  end
  -- Wine feather fletching near nock (i = 1..13)
  for i = 1, 13 do
    local x = 21 + i
    local y = 74 - i
    local w = math.min(4, math.floor((i + 2) / 2), 15 - i)
    for k = 1, w do
      im:drawPixel(x - k, y - k + 1, (k == w) and wine_hi or wine_mid)
      im:drawPixel(x + k, y + k, wine_dk)
    end
  end
  -- Sleek leaf-shaped iron bodkin/broadhead arrowhead at tip (top-right)
  for i = 0, 11 do
    local x = 67 + i
    local y = 28 - i
    local span = (i <= 2) and (i + 1) or math.max(0, math.floor((11 - i) * 0.36))
    for k = -span, span do
      local col = (k < 0) and iron_hi or ((k == 0) and iron_mid or iron_dk)
      im:drawPixel(x + k, y - k, col)
      if i < 10 then im:drawPixel(x + k + 1, y - k, col) end
    end
  end
  addOutline(im)
  s:saveAs(dir .. "trail-arrow-icon.aseprite")
  s:close()
  local r = app.open(dir .. "trail-arrow-icon.aseprite")
  r:saveCopyAs(dir .. "trail-arrow-icon.png")
  r:close()
end
