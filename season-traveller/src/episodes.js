"use strict";
// Each beat has its own pose and optional physical control. Choices are
// committed at the checkpoint, never when merely highlighting an option.
const Script = (() => {
  const say=(art,who,line,more={})=>({art,who,line,...more});
  const act=(art,line,action,more={})=>say(art,"",line,{action,...more});
  const pick=(art,line,key,options,more={})=>act(art,line,"选好了",{key,options,...more});
  const move=(art,line,action,target=.75,more={})=>act(art,line,action,{target,start:.18,...more});
  const scene=(art,...lines)=>lines.map(line=>{
    const [who,text]=line.split("　");
    return say(art,who,text);
  });
  const poem=id=>say("poem",Tale.poems[id].place,Tale.poems[id].lines.join(" "),{poem:id});
  return {say,act,pick,move,scene,poem};
})();
{
  const {say,act,pick,move,scene}=Script;
  Seven.add("S2","summit","在山坡比一比身高",()=>[
    move("summit","两指比个框，先把左下方的钟楼放在中间。","框住钟楼",.22,{start:.63}),
    move("summit","抬高取景框，去找雪山。时屿正往旁边让。","找到雪山",.68),
    ...scene("pair","寻枝　别动。","时屿　我又挡住哪儿了？","寻枝　我在看你长了多高。","时屿　跟什么比？","寻枝　后面那座。","时屿　……这十二年我也没闲着啊。"),
    pick("summit","把这一刻画在手账上。","mountain",["拍得比山高","让他顶住雪山"]),
    say("laugh","时屿","寻枝。",{pause:.55}),
    act("pair","下坡前，身后有人叫你的名字。","回头"),
    say("pair","时屿","你今天是不是还有件事没办？")
  ]);
  Seven.add("S3","tea","去湖滨广场分蛋糕",(_,s)=>[
    say("cake","铃姨","本日寿星若没赶上车，请到茶座领蛋糕！本来想装在路餐里的。"),
    say("cake","老许",(s.story.includes("deliver")?"芍药我插在茶壶里了。":"茶给你们放这儿了。")+"铃姨，说好的叉子呢？"),
    say("cake","铃姨","是谁说「我去拿」的？你们先分，我们去找。"),
    pick("cake","把小铲移到想切的位置。这一颗草莓怎么分？","berry",["留给我","一人一半","给时屿"],{start:1,action:"切下去"}),
    say("slice","时屿",v=>["转过来一点，正好朝着你。","看，两颗红心。","啊，最甜的让我吃了。"][v.berry]),
    say("slice","寻枝",v=>v.berry===2?"对啊，不然我分那么仔细干嘛？":"十八岁的第一口。嗯，好甜！"),
    ...scene("pair","寻枝　我本来想，今天要是能见到你，就把那十二张全塞给你。","时屿　现在呢？","寻枝　我刚想起来，里面好像有一张在骂你。","时屿　哪一张？","寻枝　我得先查查。","时屿　那你查好了，先给我看那张。","寻枝　每年秋天，我都给你写一张。等到了写第一张的麦田，我再亲手给你。","寻枝　你真一点儿都不记得我了吗？"),
    say("quiet","时屿","你愿意从头讲给我听吗？",{pause:.7}),
    say("laugh","寻枝","那我可要把我自己讲得厉害一点。"),
    say("paper","小满","明早我的旅行社开张！全岛最好的向导，来红桥教教我嘛。")
  ]);
  Seven.add("S4-bridge","bridge","去紫藤溪红桥试纸框",()=>[
    say("paper","小满","我的旅行社只卖一眼风景。婆婆，您要哪一眼？"),
    say("paper","阿绫婆婆","给我一眼连我也没看过的春谷。"),
    move("paper","抬高是藤花，低下去还有什么？","看看黄伞",.28,{start:.9}),
    ...scene("paper","阿绫婆婆　这桥我自己走了五十年。","时屿　蹲下来。试试小满这么高的春谷。咱们去温室。")
  ]);
  Seven.add("S4","roseWindow","在蔷薇温室找一眼春谷",()=>[
    say("bowl","小满","湖神住在正中间，转个身就能看四个季节。我要是也住那儿，旅行社就开床上。"),
    act("bowl","小满借了铃姨的石碗。湖神，能让我看看桥上还有没有客人吗？","俯身看水"),
    say("ripple","阿绫婆婆","水纹往回走了……那把黄伞！我年轻时在桥上撑过一把。麻烦让它走慢点，我还想看看那条裙子。",{sound:"water",pause:1}),
    act("paper","抬头只有花窗。时屿弯下腰，朝窗台招手。","蹲到小满的高度"),
    act("child","六岁那年，我们在树叶上撕了一个洞。第一位客人付了一片花瓣。","接过花瓣"),
    move("leaf","挪一挪叶子，找到那根小弯枝。","跟上蜗牛",.72),
    ...scene("child","小寻枝　今天它要过桥。","小时屿　它昨天也要过桥。","小寻枝　那你还买？","小时屿　我想看看它过没过去呀。"),
    say("pair","寻枝","后来我才发现，他兜里还有好几片花瓣。"),
    pick("window","先看看两边。要把哪一眼送给婆婆？","window",["蜗牛站","白帆巷"]),
    move("window",v=>v.window?"把白帆夹在两排蔷薇之间。":"将花枝的弧线对准小水碟。","举稳纸框",.66),
    say("window","时屿",v=>v.window?"我替你挡着反光。您看，船驶进花街了。":"小镜子往前一点。婆婆，坐着就能看见它的触角啦。"),
    say("window","阿绫婆婆","两张票。你们这位向导忙了一早上，自己还没看过呢。"),
    act("together","他替你举起纸框。花窗里映着两张挨得很近的脸。","把手垫在他肘下",{pause:1}),
    say("together","时屿","这一眼，咱俩一人一半。")
  ]);
  Seven.add("S5-ticket","stub","到风邮渡口的售票窗剪票",()=>[
    say("ticket","检票员","老人说湖神能把满湖的雾一口气吹开。出了岛界，就得劳驾船长自己看罗盘喽。"),
    move("ticket","把渡船票的樱花孔对准远处的雪山。","举起船票",.63),
    say("ticket","时屿","还有张用过的票……借我支笔。走，去听渡船鸣笛。")
  ]);
  Seven.add("S5","wake","听渡船鸣笛，接过手画票",()=>[
    act("ticket","时屿递来另一张手画的票。","翻到背面",{sound:"paper"}),
    say("pass","时屿","寻枝专用，坐前排。"),
    ...scene("laugh","寻枝　你还真给我发工资啊。","时屿　夏屿那天，借我当半天向导吧。","寻枝　你认路吗？","时屿　所以得借我一天，先去认认。")
  ]);
  Seven.add("tile","bell","风铃下的陶砖",()=>scene("pair",
    "时屿　北岸有个小姑娘，想在窗前种一树春天。","寻枝　湖神就把南岸的花，照进了她家的玻璃窗。",
    "时屿　小姑娘说，借我一朵真的吧。","寻枝　第二天，南岸的邮差，抱着一大捧花上山了。",
    "时屿　那到底是谁送的花？","寻枝　上山那段，是邮差自己走的呀。"),"S2");
}
{
  const {say,act,pick,move,scene,poem}=Script;
  Seven.add("H1","caulk","到灯塔船坞应招",()=>[
    say("sailcloth","夏栖","阿澈，挪挪木桶！湖神是能托起一整条船。船底有个钉眼，祂可要算在我账上。"),
    act("sailcloth","急招左手一只。会张嘴更好。","伸出左手"),
    say("eyes","寻枝","我只伸了一只手。时屿把两只都举起来了。夏栖给他画上两只眼睛。"),
    move("giant","往工作灯挪一挪，瞧瞧白帆上的影子。","汪！",.86),
    say("giant","阿澈","这是我家里最小的一只。",{start:.86}),
    act("socks","耳朵补到尾巴上啦！到蓝潮洞去吧，那儿不用等天黑。","一起抬帆"),
    say("socks","夏栖","哎，底下掉出来的那排袜子也算演员吗？",{drop:true})
  ]);
  Seven.add("H2","blue","把帆抬到蓝潮洞口",()=>[
    move("shadow","左右追上时屿的手，让狗嘴靠近耳朵。","张嘴",.58),
    say("shadow","时屿","两只左耳，好像在哪儿见过。",{open:true}),
    act("child","白帆变成了小时候的帐篷。怎么摆都只有一只耳朵。","翻过手来"),
    act("puppy","我们俩都出了左手。它一定只能听见左边。","从右边叫它吃饭"),
    say("puppy","小寻枝","听得见啊！",{turn:true}),
    say("child","小时屿","它听见你叫它吃饭了。"),
    pick("feast","阿澈在帆外给小狗配音。肚子咕噜咕噜响。","dog",["吃月亮","吃船长的帽子"]),
    move("feast","对准阿澈手里的影子。","合嘴",.68),
    say("belch","孩子们",v=>v.dog?"开船啦！夏栖叔叔的帽子呢？":"嗝！月亮在肚子里还亮呢！",{pause:.7}),
    say("belch","阿澈","我奶奶说，湖神把耳朵搁在水底下。小鱼打嗝，北岸都听得见。"),
    pick("fingers","你把手放低，他的手还停在原处。","touch",["把食指搭过去","让小狗蹭蹭他"]),
    say("fingers","阿澈","还有一只耳朵……",{linger:true,pause:1.25}),
    say("sailcloth","阿澈","我把它画下来，给小满寄过去！",{sound:"paper"})
  ]);
  Seven.add("H3","drops","去洞口听雨",()=>[
    say("rain","后排的小孩","还有一只耳朵……"),
    say("copper","阿澈","那么大的雨，连帆里的人都没听清呢。你听，铜碗里响了两声。",{sound:"water",pause:1.1}),
    ...scene("copper","时屿　咳。来一碗面，加蛋。","夏栖　加两个？外套给你们，我去收袜子！"),
    move("rain","时屿让出半块干石头。挪开视线，看看外头的水。","伸手试雨",.78),
    ...scene("quiet","寻枝　你看出来多久了？","时屿　从你把手伸出去试雨，试了三遍开始。","寻枝　那你倒是说呀。","时屿　我还没想好怎么约你明天出来。"),
    say("quiet","寻枝","好啊！",{pause:.68}),
    pick("invite","他这才从兜里掏出一张写满小字的船票。","invite",["按原稿再约一次","我明天很闲的"]),
    say("invite","时屿",v=>v.invite?"那就说好啦。明早珊瑚浅湾见。":"根据本地的气候……你先别笑啊！明早，珊瑚浅湾见。")
  ]);
  Seven.add("H4","seaArch","到珊瑚浅湾赴约",()=>[
    act("steps","闭上眼走三步。脚下的水很浅。","第一步"),
    pick("steps","一只小旗歪了。","peek",["第二步","第二步就偷看"]),
    act("steps",v=>v.peek?"他竟然用脚趾把小旗扶正了。":"右边传来轻轻的水声。","第三步",{flag:true}),
    say("reefFrame","时屿",v=>v.window?"欢迎回到白帆巷。石拱门那边的船，可是真的。":"蜗牛站的贵客请留步。今天寄居蟹号……晚点。"),
    act("reefFrame",v=>v.window?"他替我挡着反光。等我夸完，他才挽起湿了的裤脚。":"寄居蟹横着跑了。他连忙把牌子翻到背面。改道！","翻开讲解稿",{flip:true}),
    act("together","背面只有一行字。「今天别让她一直举着。」他的手又酸了。","托住他的手肘，一起看海"),
    act("reefFrame","想看多久都可以。","和他交换相机",{flip:true}),
    say("portrait","时屿","能不能也替我拍张正面的？我想洗一张寄给家里。",{straight:true}),
    pick("portrait","他把肩膀绷得好直。","laugh",["请两只左耳看镜头","学他念邀请词"]),
    pick("portrait","左右构图，等他抬眼。","crop",["偏左","正中","偏右"],{start:1,action:"按快门",sound:"paper"}),
    pick("portrait","照片夹在相机背面。","print",["留下来","再拍一次","用刚才的抓拍"],{sound:"paper"}),
    act("together","轮到我们俩了。你站那块石头，不对，是这块……","咔嚓！",{sound:"paper"})
  ]);
  Seven.add("H5-water","firefly","去流萤沙洲走近路",()=>[
    pick("sand","脱掉鞋。水才刚到脚背。","wet",["踩进水里","沿着干沙走"]),
    act("sand","你的鞋带松了。时屿把两根鞋带交叉，系成了提手。","看看他的鞋",{trail:true,pause:1.4}),
    pick("shoes","扑通。掉进水里的，倒是他自己的鞋。","chase",["追两步","在这里等它"],{pause:.85}),
    say("shoes","寻枝",v=>v.chase?"搁浅在脚边啦。":"捞到了！",{land:true,pause:1.5}),
    act("flies","第一点萤火从草间升起。","关掉手电，引萤"),poem("summer")
  ]);
  Seven.add("H5","stars","数一数水里的星星",()=>[
    pick("flies","时屿指了指你的帽檐。","look",["看水里的他","转头看他"]),
    say("look","","",{pause:1.1,smile:true}),
    ...scene("look","寻枝　时屿。","时屿　嗯？","寻枝　……时屿。","时屿　嗯。","寻枝　你都不问我干嘛？","时屿　头一声是想让我回头。第二声呢？","寻枝　第二声，想让你再这么看我一下。"),
    act("laugh","","跑到他前面"),
    ...scene("pair","寻枝　明天陪我去麦田，好不好？","时屿　好。骂我的那张，找着了吗？")
  ]);
  Seven.add("R1","roseWindow","小满的歪耳纸狗",()=>[
    move("display","蹲低一点，看看阿澈的来信。","让纸狗钻进窗里",.6),
    say("display","小满",v=>(v.dog?"帽子我给它留着呢！":"它打了个亮嗝！")+(v.window?"白帆有船长了。":"蜗牛吓得缩进壳里了。")),
    act("display","时屿付了一片花瓣。今天两位半价。","收好半片找零")
  ],"H2");
  Seven.add("R2","bench","两个人的阴凉",()=>[
    move("quiet","再挪一寸，帽檐就能替两个人挡太阳。","往里坐",.65),
    say("laugh","寻枝","你明明也带了帽子。怎么又笑着塞回去了？")
  ],"H5");
  Seven.add("R3","blue","加演一场",()=>[
    act("cupShow","洞口多了一只空杯。帆后面，谁的鞋尖露出来了？","轻敲杯沿"),
    act("cupShow","帆后回了两下。","再敲一下",{knock:1,pause:.77}),
    act("cupShow","又是两下。最右边那双鞋，悄悄往里挪了挪。","敲第三下",{knock:2,pause:.9}),
    say("cupShow","阿澈","帆掉了！演员表里最高的那个，手还没洗哪。",{knock:3,pause:1.6}),
    ...islandCredits()
  ],"H5");
}

// The same piece of paper hangs in the cave after the encore, even in older saves.
function islandCredits() {
  return [
    Script.move("castList","阿澈把最后一行写得比主演还大。夏栖借了支铅笔。","沿晾衣绳画过去",.85,{start:.15}),
    Script.act("castList","夏栖　这下齐了。谁晾的谁收啊。","把演员表挂回洞口",{hung:true,sound:"paper"})
  ];
}
