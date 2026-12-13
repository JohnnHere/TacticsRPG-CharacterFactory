const fs=require("fs")
const ch="characters/orc-archer/",v=ch+"v1/",g=v+"surgical-v1/"
const frames=[]
for(const [action,index,guide,raw] of [["Idle",0,v+"C02/",v+"C02/nano_raw.jpg"],["Defeat",4,g,g+process.argv[2]]]){
 if(!fs.existsSync(g+action+".png"))continue
 const files={reference3d:guide+"molde.blend",cel:guide+"molde.png",mask:guide+"molde.png",palette:v+"referencias/OrcWarrior_v11.gpl",pose:guide+"pose.json",recipe:guide+"molde.py",provenance:guide+"nano.txt",raw,master:g+action+".aseprite",preview:g+action+".png",intermediate:g+action+"/"+action+".png"}
 frames.push({character:"orc-archer",race:"Orc",job:"Archer",version:"v1",direction:"front_r",guideDirection:"front_r",action,index,groundY:126,files,provenance:{shotId:"surgical-v1-"+action+"-front_r-0"+index,maskChannel:"alpha",stage:"surgical-review",finalPending:true},transform:"UNAVAILABLE"})
}
fs.writeFileSync(ch+"source/training-pairs.json",JSON.stringify({schemaVersion:1,frames},null,2)+"\n")
