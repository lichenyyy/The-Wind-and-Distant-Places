"use strict";
const Letters = [
  ["01", "时屿，我今天掉了一颗牙。你要是也掉了，先别扔，回来比一比。", "缺一颗牙的笑脸"],
  ["02", "我会一个人坐到终点站了。回来的时候坐反了。这行别看。", "两个反向箭头"],
  ["03", "蜗牛今天过桥了！我没骗你。桥是我拿过去的。", "一根小弯枝"],
  ["04", "时屿是个大笨蛋。搬那么远，也不把地址写在我手心里。", "「大」描了三遍"],
  ["05", "我们班换座位了。新同桌叫小雨。我有一次把她的名字写成小屿。你看，都怪你。", "两张小课桌"],
  ["06", "放学以后想跟你去买一袋栗子。我一个人买，走到水车就吃完了。", "油渍一样的小圆点"],
  ["07", "我学会画手了。画你的时候，还是画成六岁那么大。", "一大一小两个手掌"],
  ["08", "今年长高好多。你最好也努努力。", "一只踮脚的猫"],
  ["09", "我有张照片拍得特别好。人家问我想给谁看，我说评委。", "背面小字「还想给你看」"],
  ["10", "今天有人问我以后想做什么。我说想摆个摊，卖自己拍的四季岛。", "折叠桌与相册"],
  ["11", "我在练习见到你的第一句话。现在定下来的是，嗨。", "六种被划掉的开场白"],
  ["12", "我想好了。见到你，先问你今天有没有空。以前的事情，边走边讲。", "空白的半边路"]
];
const Autumn=(()=>{
  const {say,act,pick,move,scene,poem}=Script;
  const numbers=Letters.map(row=>row[0]);
  const answers=[
    "来，数数我还缺几颗。","请确认方向。回程该往哪儿走？","这片叶子当桥，我往你指尖再挪一点。",
    "手心里这个字，还在吗？","寻之……劳驾，帮我添上那棵树。","你当年那家，纸袋什么颜色？",
    "我的手影叠上去，大小刚好。","我蹲一点。今天你比我高。","评委的第一条评语，我想带回家。",
    "纸角上画张桌子。我替你看摊。","嗨。……啊，又让你抢先了。","下一行空着。你想去哪儿，就写哪儿。"
  ];
  const readCard=number=>say("card","寻枝的字",v=>Letters[number??v.first][1],{number,sound:"paper"});
  const answer=say("palm","时屿",v=>answers[v.first],{reply:true});
  const revisit={id:"answers",name:"再听一次回信",spot:"ladder",make:()=>[
    pick("card","还想听哪一张的回答？","first",numbers),readCard(),answer
  ]};
  Seven.add("A1","harvest","在麦田小站拨开纸页",()=>[
    pick("card","车只停三分钟。拨一拨纸页，十二张的地址都空着。","preview",numbers,{sound:"paper"}),
    poem("autumn"),
    pick("windPage","一阵风要把秘密吹到白线外面去了。","shield",["背过去，不许看","帮我挡一下风"]),
    say("windPage","寻枝",v=>v.shield?"他按着纸角，只看麦田。":"车窗倒影里，他慌忙捂住了眼睛。",{cover:true}),
    act("pair","走吧。你跟我来，去找窗户上那架歪梯子。","沿田埂走")
  ]);
  Seven.add("A2","ladder","找柿子坡的红梯子",()=>[
    say("ladder","秋禾","邮差说猫踮脚不算身高，那耳朵呢？"),
    say("pot","秋禾","我爸说，湖神把咱们每一个秋天都收好了。我倒要看看，他年轻时到底能不能单手扛梯子。"),
    move("pot","秋禾把陶碗推过来。","转向红梯子",.62),
    say("pot","秋禾","水纹从碗沿退回来了。那架梯子还没掉漆呢！爸，另一只手呢？",{magic:true,pause:1.2,sound:"water"}),
    say("ladder","秋禾爸爸","泥鞋早换啦。看看我的新鞋底。"),
    move("ladder","你按着刻度，我放平尺子。","沿猫耳往下看",.32,{start:.83}),
    say("quiet","寻枝","我们有个邮局，寄得可慢了。"),
    act("child","放学来不来？我有一件大事。","放进果篮"),
    move("basket","明明只隔着三步，我们非要用它寄信。","拉绳",.8),
    ...scene("child","小寻枝　你得在那头等！","小时屿　可是我想跟你一起等信。","小寻枝　那谁回呀？","小时屿　我跑过去。你别走。"),
    move("basket","他先于篮子跑回来，装得比我还好奇。","一起拆信",.25,{start:.84,check:true}),
    say("pair","寻枝","他还要跑回来，陪我一起等。"),
    pick("ladder","轮到我了。","height",["踮脚","算上帽子","站直"]),
    say("ladder","寻枝","认真一点！……这下真差了一截。",{measure:true})
  ]);
  Seven.add("A3","ladder","走向树荫下的长凳",v=>[
    move("handover","他替你腾了半张凳子。拿着本子，走近一点。","亲手给他",.61,{start:.04}),
    say("received","","十二张，连同纸套，都落在了他手里。",{sound:"paper",pause:1.22}),
    ...scene("quiet","寻枝　你自己看吧。我去买个柿子。","时屿　寻枝。","寻枝　干嘛？","时屿　坐这儿陪我等信，好不好？"),
    pick("card","你先看骂你的那张。嗯……还是我来挑。","first",numbers,{start:v.preview,action:"放在两人中间"}),
    readCard(),answer,
    {...readCard(3),omit:v=>v.first===3},
    move("palm","他认真伸出手。把字写大一点。","在掌心写「笨」",.59),
    say("palm","时屿","收好了。",{fist:true,pause:.65}),
    {...readCard(11),omit:v=>v.first===11},
    ...scene("pair","时屿　寻枝，你今天放学以后有空吗？","寻枝　我都毕业了。","时屿　那你今天放得挺早。"),
    move("reread","往右翻，看看他的拇指停在哪一行。","跟他放学去",.88,
      {start:.05,stopAtTarget:true,sound:"paper"})
  ]);
  // Preserve the numbered stops used by existing v5 journeys. Values from
  // 10 onward are new actions between those stops, not new story flags.
  Seven.add("A4-bag","chestnuts","去夜市赶放学",()=>[
    move("queue","校铃刚响。他拉了拉背包带，指向队尾。","跟着学生排队",.68,
      {checkpoint:10,stopAtTarget:true}),
    say("queue","秋禾","你俩先从儿童半价这队出来。瞧，阿澈寄来的纸狗也到啦。",
      {checkpoint:0,turned:true,pause:.86}),
    say("sack","时屿",v=>v.first===5?"你当年那家，纸袋什么颜色？":"热的，换着拿。",{checkpoint:1}),
    move("sack","他撑开纸袋。把热栗子从铁铲上倒进去。","接过纸袋",.77,
      {checkpoint:11,stopAtTarget:true}),
    pick("sack","挑出最圆的这一颗。","nut",["给他","自己吃","留到桥上"],{checkpoint:2}),
    move("peel","他用指甲挑开了一条小缝。帮他掀掉最后一片壳。","别弄碎了",.73,
      {checkpoint:12,omit:v=>v.nut!==0,stopAtTarget:true}),
    act("snapshot","时屿　剥得这么好，要不要拍一张？","举起相机",
      {checkpoint:13,omit:v=>v.nut!==0}),
    say("pocket","时屿","这回能走到水车吗？",{checkpoint:14,omit:v=>v.nut!==1}),
    move("pocket","寻枝　你看我手上还剩什么？","把手摊开",.74,
      {checkpoint:15,omit:v=>v.nut!==1,stopAtTarget:true}),
    act("saveNut","趁他低头数袋角，把这颗藏好。","折起纸袋的一角",
      {checkpoint:16,omit:v=>v.nut!==2}),
    say("lastNut","",v=>["快门响的时候，他已经吃掉了。","他往口袋里一摸。还有一袋！","纸袋还暖着。等到桥上吧。"][v.nut],
      {checkpoint:3,pause:1.18,sound:"paper"})
  ]);
  Seven.add("A4","moonBridge","去月桥比一比手",()=>[
    move("splitNut","他摸到了纸角里那一颗。掰开，挑大的一半。","拿走大的",.74,
      {checkpoint:10,omit:v=>v.nut!==2,stopAtTarget:true}),
    say("bridgeLight","时屿",v=>v.nut===2?"小的也放上去。本来就是给你留的。":"船把月亮分成了两半。",
      {checkpoint:0,pause:1.13}),
    pick("seventh","他翻到第七张。纸上的手还停在六岁。","hand",["借一下你的手","等他问"],
      {checkpoint:1,sound:"paper"}),
    say("askPalm","时屿",v=>v.hand?"我能对一下第七张吗？":"好。",{checkpoint:2,pause:.53}),
    pick("compare","他的手心朝上，指尖还弯着。","beside",["贴上掌心","并排摊手"],{checkpoint:3}),
    move("measure","沿着第七张的小手印，把你的手往前送。","比一比",.76,
      {checkpoint:11,stopAtTarget:true}),
    move("withdraw","我先把手收回来，想翻到下一张。","捏住纸角",.21,
      {checkpoint:12,start:.78,stopAtTarget:true,sound:"paper"}),
    say("again","时屿","再比一下。",{checkpoint:4,pause:1.02}),
    move("repeatPalm",v=>v.beside?"他把手往旁边让了一点。":"他等着，掌心还是热的。",
      "再比一次",.76,{checkpoint:13,stopAtTarget:true}),
    say("glance","寻枝","有哪里没比到吗？",{checkpoint:5}),
    say("glance","时屿","比到了。",{checkpoint:6}),
    say("glance","寻枝","那……",{checkpoint:7,pause:.66}),
    say("glance","时屿","刚才太快了。",{checkpoint:8,pause:1.15}),
    act("roundMoon","桥下，又凑圆了。","一起往水车坊走",{checkpoint:14,pause:1.35})
  ]);
  Seven.add("A5","wheel","到银杏水车坊歇脚",()=>[
    say("postman","晚班邮差","有人在信上写，劳烦湖神转交。祂再神通广大，也没替我拆过一封信。地址还得好好写。"),
    say("postman","晚班邮差","给家里写信？拿两张，第一张总容易写得太客气。",{sheets:true,sound:"paper"}),
    pick("waitMail","他坐下写信。","wheel",["听水车","看车铃","翻今天的构图"]),
    move("listenMill","水车每转一格，笔尖就往前挪一点。","跟着水花转一圈",.84,
      {checkpoint:20,start:.07,omit:v=>v.wheel!==0,stopAtTarget:true}),
    move("bikeBell","车铃映着西边的太阳。","拨一下车铃",.7,
      {checkpoint:21,omit:v=>v.wheel!==1,stopAtTarget:true}),
    move("contactSheet","把浅湾的照片推到中间。","翻到今天的构图",.76,
      {checkpoint:22,omit:v=>v.wheel!==2,stopAtTarget:true}),
    say("quiet","时屿","能替我选张十八岁的正面照吗？",{checkpoint:3,pause:.64}),
    pick("photo","照片放进这只白信封，不用寄。","photo",["浅湾留影","正中抓拍"],{action:"交还给他",checkpoint:4}),
    move("sealLetter","把选好的照片推入白信封。","看他封好家书",.79,
      {checkpoint:23,start:.11,stopAtTarget:true,sound:"paper"}),
    say("envelope","寻枝","我这个向导，明天带你去看灯？",{sealed:true,sound:"paper",checkpoint:5}),
    ...scene("quiet","时屿　明天能不能不当向导？","寻枝　嫌我贵？","时屿　我想约你去。","寻枝　……哪一种约？","时屿　我刚才在纸上练了两遍的那一种。")
      .map((line,i)=>({...line,checkpoint:i+6,pause:[.54,0,1.19,.57,.92][i]})),
    move("draft","他翻过练习纸，第二行小了一半。","画一个勾",.81,
      {start:.08,checkpoint:11,stopAtTarget:true}),
    move("draft","还有一行。","再画一个勾",.81,
      {start:.08,checkpoint:12,marks:1,stopAtTarget:true}),
    say("draft","寻枝","两次我可都答应了。",{marks:2,checkpoint:13,pause:1.26})
  ]);
  Seven.add("R4","seaArch","把第七张举到海天线",()=>[
    move("tracing","他的手从纸背合上来。","对齐六岁与十八岁",.56,{trace:true}),
    say("tracing","时屿","瞧，两只手都在挥。",{trace:true,pause:1.13})
  ],"A3");
  Seven.add("R5","tea","别再等错地方",()=>[
    say("chairs","老许","我等在店里，她怎么总去广场呢？"),
    move("chairs","把老许的椅子搬过来。","放在桌边",.37,{start:.04}),
    move("chairs","铃姨的放另一边。","摆好",.64,{start:.95,second:true}),
    say("slice","寻枝",v=>v.berry===2?"时屿搬过自己的椅子，在我这边放了两颗草莓。":"他连我切草莓的手法都学去了。")
  ],"A5");
  return {revisit,answers};
})();
