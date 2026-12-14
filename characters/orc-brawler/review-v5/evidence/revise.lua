local out=app.params.dir..'/'
local orig=out..'../playtest-v4-matte/'
local P=app.pixelColor
local colors={['.']=0}
for k,v in pairs({['#']=0x0c0f12,['1']=0x1a2910,['2']=0x2a3f16,['3']=0x3a541e,['4']=0x4d6b26,['5']=0x5e7b2c,['6']=0x748b36,a=0x230e16,b=0x36171f,c=0x4b2226,d=0x63302e,e=0x7d403b,i=0x181a20,o=0x25282f,w=0xc2c4c7,h=0xa2a4a7}) do colors[k]=P.rgba(v>>16,(v>>8)&255,v&255,255) end
local heads=json.decode(io.open(out..'heads.json','r'):read('*a'))
local function repair(im,n)
 local function draw(x,y,rows)
  for j,row in ipairs(rows) do for k=1,#row do
   local code=row:sub(k,k)
   if code~=' ' then im:drawPixel(x+k-1,y+j-1,assert(colors[code])) end
  end end
 end
 local info=heads[n+1]
 local x,y=info.mid,info.t
 local fr=n<5 or n>=20 and n<36 or n>=68 and n<=72 or n==88 or n==92
 local fl=n>=5 and n<10 or n>=36 and n<52 or n>=73 and n<=77 or n==93 or n==97
 local br=n>=10 and n<15 or n>=52 and n<=59 or n>=78 and n<83 or n==98 or n==101 or n==102 or n==118
 local bl=n>=15 and n<20 or n>=60 and n<68 or n>=83 and n<88 or n==103 or n==106 or n==107 or n==123
 if fr or fl or br or bl then
  -- Retouch the scalp on the original exposed skull of each cel. Never move the body.
  local band=y+5
  local left=x-9
  draw(left,y-2,{
    '......#######......',
    '....##3445543##....',
    '...#34555555443#...',
    '..#3455555544443#..',
    '.#234555545544433#.',
    '.#233345544333332#.',
    '#12233344333332221#'})
  if fr then
   draw(left,band,{'#12333221aabbbcccc#','#12221abccdddcccbba#','#12aabcccccbbbaaa###'})
  elseif fl then
   draw(left,band,{'#accccbbbaa1233332#','#dccddddccccba1221#','#aabbccccbbbbbaa11#'})
  elseif br then
   draw(left,band,{'#12333344443333221#','#12233333332221aba#','#1122222211abcccb##',' #1aabbcccccbbba#',' #bbccccbbbaaa##'})
  else
   draw(left,band,{'#23333344444333221#','#ab123333333332221#','#cccbba12222222211#',' #bbcccccbbaa1111#','  #aabbbccccbbba#'})
  end
  if (n<=4 or n==68 or n==72 or n==88 or n==92) then
   draw(63,y+8,{'123445544332##','234555544553##','23211134111##','253#hw#21#h#.','35542113531#.','24444312532#.','23334321ii2#.','13223443332#','1334h44334h#',' 124wi1111w##','  1344554432##','  #23334432#','   #22233321#','    #122221#','     ######'})
   draw(74,y+7,{'#...','#...','2#..','1#..','2#..','1#..','1#..','#...','#...','1#..','2#..','2#..'})
   draw(53,y+6,{'####','#45##','#5443##112','#443333222','.#32212123','..#2212133','...#212243','....#12222','.....#122'})
   draw(53,y+6,{'####','#45##'})
  elseif n>=5 and n<=9 or n==73 or n==77 or n==93 or n==97 then
   draw(51,y+8,{' #34445544332',' #45555445543',' #11143311123',' #h#12#wh#353',' #13442112455',' #23521344442',' #21ii2334332',' #33344433221',' #h434444h331',' #w111111w421',' #2344554431#',' #233443322#','  #1233322#','   #12211#','    #####'})
   draw(49,y+8,{'..#','..#','..#','..#','..#','..#','..#','..#','..#','..#','..#','..#'})
   draw(65,y+6,{'       ###','     ##34#','11###3333#','23333223#','1321122#','321122#','22122#','1221#'})
  end
 elseif n==112 then
  -- A defined nape, folded cloth, ear and brow against the ground.
  draw(82,97,{
   '      ########',
   '    ##1122221##',
   '   #12334443321#',
   '  #1234455544321#',
   '  #23455565544321#',
   ' #123455555554432#',
   ' #123445555544332#',
   ' #122344444443322#',
   '#i122233444333221#',
   '#21a112233333211a#',
   '#321bba1112211abci#',
   ' #21bbccbbbbcccb1#',
   ' #11aabcccccbba12#',
   '  ##211aaaaa11221#',
   '   #123311123321#',
   '    #1221212221#',
   '     #11232211#',
   '      #111111#',
   '       #######'})
 elseif n==117 then
  draw(20,100,{
   '      ########',
   '    ##2333332##',
   '   #34555554432#',
   '  #3455666554432#',
   ' #234555555544321#',
   ' #234455555444321#',
   ' #223344444443321#',
   ' #122333443333221#',
   ' #a1122233332211a#',
   ' #cbba1122211abbc1#',
   ' #bccccbbbbccccb12#',
   ' #1aabbcccccbaa121#',
   '  #2111aaaaa1121##',
   '  #1233211123311#',
   '   #12221212221#',
   '    #112232211#',
   '     #1111111#',
   '      ########'})
 end
end
local n=0
for _,state in ipairs{'Idle','Walk','AttackUnarmed','Hit','Defeat'} do
 local s=app.open(orig..'masters/'..state..'.aseprite')
 for i,f in ipairs(s.frames) do
  local im=Image(s.spec)
  im:drawSprite(s,i)
  local old=im:clone()
  repair(im,n)
  if not im:isEqual(old) then
   -- Cool the deepest occlusion colors, keeping the V11 palette and highlights.
   local budget=0
   local function saturation(c)
    local r,g,b=P.rgbaR(c),P.rgbaG(c),P.rgbaB(c)
    return 1-math.min(r,g,b)/math.max(r,g,b,1)
   end
   for it in im:pixels() do if P.rgbaA(it())==255 then budget=budget+saturation(it())-.45035 end end
   for _,v in ipairs({colors['1'],colors.a,P.rgba(37,25,22,255),colors['2']}) do
    for it in im:pixels() do
     if budget<=0 then break end
     if it()==v then it(colors.i); budget=budget-saturation(v)+saturation(colors.i) end
    end
   end
   for z,l in ipairs(s.layers) do
    local cel=l:cel(i)
    local layer=Image(s.spec)
    layer:drawImage(cel.image,cel.position)
    for it in im:pixels() do
     if it()~=old:getPixel(it.x,it.y) then
      local slot=it()==colors['#'] and 2 or 1
      layer:drawPixel(it.x,it.y,z==slot and it() or 0)
     end
    end
    local bounds=layer:shrinkBounds()
    cel.image=Image(layer,bounds)
    cel.position=Point(bounds.x,bounds.y)
   end
   im:saveAs(out..'package/'..heads[n+1].f)
  end
  n=n+1
 end
 s:saveAs(out..'masters/'..state..'.aseprite')
 s:close()
end
assert(n==128)



