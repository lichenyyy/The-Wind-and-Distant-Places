"use strict";
{
  const {say,act,pick,move,scene,poem}=Script;
  Seven.add("W1","stove","在雪夜灯街的茶铺重新见面",v=>{
    // The eleventh card already added one line to older saves. Keep every
    // original number on both routes, and give the new shots their own IDs.
    const joke=v.first===10, h=Number(joke);
    const slide={stopAtTarget:true,dateMotion:true};
    return [
      say("pair","寻枝","先背过去。我沿街走一小段，再正式来赴约。"),
      move("walkBack","他真的背过身去了。往左走，到茶铺的橱窗前。","在窗边停下",.15,{...slide,start:.84,away:true,checkpoint:20}),
      move("frost","咦，玻璃里……他把围巾拆了。","看他重新围好",.85,{...slide,start:.14,checkpoint:21}),
      move("frost","先是悄悄抬了抬手，接着……","看他再试一次",.85,{...slide,start:.14,rehearse:true,checkpoint:22}),
      pick("walkBack","趁他还没发现，从哪边回去？","approach",["茶铺前","绕到灯后","跑过去"],{checkpoint:1}),
      move("walkBack",v=>["从茶香里走回他身边。","躲到灯架后，再探出头。","跑过这半条街，去见他。"][v.approach],"让他看见我",.84,{...slide,start:.15,checkpoint:2}),
      ...(joke?[say("hello","寻枝","嗨！这句我练了一年。",{joke:true,checkpoint:3})]:[]),
      say("hello","时屿","嗨。",{pause:.83,checkpoint:3+h}),
      pick("hello","要不要学他刚才那个动作？","wave",["嗨","大幅度挥手"],{checkpoint:4+h}),
      move("firstSip","他把暖和的那一杯递给我。","喝一口",.16,{...slide,start:.84,checkpoint:23}),
      ...[0,1,2].map(n=>move("teaSwap",["他手里那杯，是什么味道？","唔。再换回来尝一口。","等一下……最后换一次。"][n],
        ["换给我尝尝","换回来","再换一次"][n],n===1?.16:.84,
        {...slide,start:n===1?.84:.16,swap:n,checkpoint:5+h+n})),
      say("teaLaugh","寻枝","怎么一样的？",{checkpoint:8+h}),
      say("teaLaugh","时屿","我也想看看你第几次才会发现。",{checkpoint:9+h}),
      say("peonyLight","白岑","铃姨的芍药开到北岸了。帮我看看，纸灯转起来的时候，阿澈的狗还会跑吗？",{pause:1.35,checkpoint:10+h})
    ];
  });
  Seven.add("W2","pattern","找白岑一起试灯",()=>[
    say("glass","白岑","这点儿光，只够跟湖神借一眼。山上那盏可了不得，听说能把一辈子的事照得明明白白。借你的那一眼，行吗？"),
    move("glass","帮白岑把玻璃碗摆到灯前。","让灯光透过水面",.82,{checkpoint:20,dateMotion:true,stopAtTarget:true}),
    pick("glass","白岑等你点头，另一手拿着小满寄来的纸景。","private",["愿意借景","这一眼想自己留着"]),
    say("glass","白岑",v=>v.private?"那就用小满的剪纸。这片压花是邮差从南岸捎来的。":"瞧！水纹往回收了，连那把黄伞也在。",{borrow:true}),
    pick("paperDog",v=>(v.dog?"船长帽":"月亮")+"和小狗，谁追谁？","spin",["正转","倒转"]),
    act("paperDog","小满的票样也来了。再转一格。","让春谷经过",{window:true}),
    move("lampPair","白岑说，靠一点。好，两个影子挤进一格了。","朝左跨半步",.32,{start:.7,dateMotion:true,stopAtTarget:true}),
    move("lampPair","他也跟了过来。","朝右挪",.66,{start:.32,dateMotion:true,stopAtTarget:true}),
    act("lampPair","这次我没有动。","等他发现",{pause:1.25}),
    ...scene("lampPair","时屿　……灯都转过去了。","寻枝　我知道呀。","时屿　那我能站这儿吗？"),
    say("lampPair","寻枝","你再过来一点。",{pause:1.2,close:true})
  ].map((b,i)=>({...b,checkpoint:b.checkpoint??(i?i-1:0)})));
  Seven.add("W3","vapour","在温泉擦开起雾的窗",()=>[
    say("steam","清一","我小时候求湖神把整座雪山搬进我家。第二天一看，好家伙，真在我家窗户里。"),
    move("steam","擦一擦，让雪峰刚好落到方糖上。","擦开水汽",.79),
    say("child","寻枝","这是六岁时，冬灯岭山脚的午后。"),
    ...[1,2,3].map(n=>act("sugar","小时屿用小勺扶着糖山。",n===3?"吃掉最后一块":"放第"+n+"层",{level:n})),
    ...scene("child","小时屿　灯塔呢？","小寻枝　最上面那层，得长大以后才让放。","小时屿　你就是想吃。","小寻枝　那你要不要长大以后跟我去嘛？","小时屿　去。春谷、夏屿、秋穗原也都要去。","小寻枝　好呀。谁先长大，谁就等一下另一个。"),
    act("pinky","两根小指上还沾着糖。","拉钩",{small:true}),
    pick("sugar","清一替我们多放了一块。","sugar",["放到雪山上","分进两杯热牛奶"],{level:3}),
    say("sugar","寻枝","我在糖山图最上面画了两双鞋。",{level:4})
  ]);
  Seven.add("W4-hut","snowHut","去冰瀑谷小屋看雪",()=>[
    say("broom","时屿","那边有一串松鼠脚印。清一，我替你扫台阶吧。"),
    move("broom","沿木栏往右挪，陪他绕开脚印。","把扫帚还给清一",.84)
  ]);
  Seven.add("W4","iceCurtain","听冰下的水，在栏杆画画",()=>[
    pick("snow","在雪上画一横、圈一圈，或点一下。时屿等着接笔。","draw",["一横","圆圈","一点"]),
    act("snow",v=>["一节车厢，开往春谷。","还是两只左耳。","一个撑着黄伞的小人。"][v.draw],"一起按手印",{finish:true}),
    pick("printHands","这里是平地，他扫得真干净。","lean",["想牵一下","借我靠一下"]),
    say("quiet","寻枝",v=>v.lean?"借我靠一下。":"我能牵你一下吗？"),
    say("quiet","时屿","好。",{pause:.55}),
    ...scene("joined","寻枝　我还想了个挺好的理由。说这段路滑。","时屿　嗯。","寻枝　你怎么也不问问？","时屿　我刚才来的时候，把这段扫了。","寻枝　……那你还牵？","时屿　你又没说是因为路滑。").map((b,i)=>({...b,hands:i===0||i===4,omit:v=>v.lean})),
    ...scene("lean","寻枝　你别站得这么直呀，我又没打算把你借走。","时屿　借走也行。").map(b=>({...b,omit:v=>!v.lean})),
    act("joined",v=>v.lean?"他替你掖好围巾，肩膀放松下来。":"他牵着你的手，等你先迈步。","一起走")
  ]);
  Seven.add("W5","lanterns","回到灯街，用第二个勾",()=>[
    act("draft","白岑开始收灯样了。","指一指第二个勾",{marks:2}),
    ...scene("quiet","寻枝　这个我想用在明天。","时屿　想去哪儿？","寻枝　你明明知道。还有，我有一句话，想上去以后当面说。","时屿　我也有。","寻枝　我好像知道你那句是什么了。","时屿　那我也得自己说。","寻枝　好。我们爬到山顶，先看日出。看完，谁也不许装作在看风景。"),
    pick("pinky","他先伸出小指。","order",["我先说","你先说"]),
    ...scene("pinky","寻枝　说完我还要听你从六岁讲起。你这些年到底是怎么过的？","时屿　好。这件事，我想先讲给你听。"),
    act("cups","他低头在预订簿上写了两杯。","一起去选口味")
  ]);
  Seven.add("W6-hut","cairn","去山屋挑手套",()=>[
    say("cups","守山人",v=>v.drink?"蜂蜜在左，橘皮在右。":"橘皮在左，蜂蜜在右。"),
    pick("mitts","白岑留下了一排单只手套。故意挑两种颜色。","glove",["红的给我","蓝的给我"]),
    act("mitts","前面就是最高的地方。","一起出发")
  ]);
  Seven.add("W6","firstLight","和他一起等日出",()=>[
    act("sun","等两个人都站稳，望向南岸钟楼。","等第一束光"),
    say("sun","","",{rise:true,pause:1.35}),
    act("sugar","这次可以把最上面一层放好了。","补完糖山图",{level:5}),
    poem("winter"),
    act("summit","他又往旁边让。","把他拉进来",{pull:true}),
    say("joined","时屿","这回又挡住了？",{peak:true,smile:true,sound:"paper"}),
    say("joined","寻枝","这回我就想看你。",{peak:true,smile:true,pause:1.3}),
    act("sun","","再看一会儿，收好手套",{rise:true})
  ]);
  Seven.add("R6","harvest","车窗上缺一个勾",()=>[
    move("train","车窗起雾了。他写了「我想约你去」。","画一个勾",.68),
    say("train","时屿","下一节还有空，慢慢写。",{done:true})
  ],"W1");
  Seven.add("R7","moonBridge","又走到月桥中间",v=>[
    say("moonAsk","时屿","今天还量手吗？",{pause:.65}),
    pick("moonAsk","他停在栏杆旁，等你回答。","moon",["伸出手","并肩看月亮"],
      {start:v.lean===0?0:1}),
    move("moonReach","把手慢慢伸到他手心里。","就这样放着",.76,{stopAtTarget:true,omit:v=>v.moon!==0}),
    move("moonWatch","他让了半步。往右挪一点，和他看同一个桥洞。","在这里停下",.61,
      {stopAtTarget:true,omit:v=>v.moon===0}),
    say("moonRest","寻枝",v=>v.moon?"这儿正好，桥洞里装得下一整个月亮。":"这回不翻第七张啦？"),
    say("moonRest","时屿",v=>v.moon?"嗯。站这儿，两个人都看得见。":"嗯。那张得腾出一只手才能翻。",{pause:.7}),
    act("moonTogether","桥洞底下，先钻出来一小团橘色的光。","和他一起看向水面",{pause:.62}),
    move("moonBoat","桥下有盏灯。沿着水面，跟它走到月亮中间。","看船过去",.5,
      {start:.06,sound:"water"}),
    say("moonWake","","船头把月亮分成了两半。",{pause:1.28}),
    act("moonStill","两半月亮又慢慢凑圆了。","一起离开栏杆",{pause:1.66})
  ],"W4");
  Seven.add("R8","stove","试调明早的饮料",()=>[
    pick("cups","清一摆出两只杯子，你选哪一种？","drink",["橘皮","蜂蜜"]),
    say("cups","时屿","我换另一种。这样你两杯都能尝。")
  ],"W5");
}
