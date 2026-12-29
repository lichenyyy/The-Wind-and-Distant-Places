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
