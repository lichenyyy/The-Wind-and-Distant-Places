"use strict";
// Only the first scene is a world interaction. The following three run in
// the close-up layer, with no real-world travel, exploration or weather.
const Finale=(()=>{
  const {say,act,pick,move,scene}=Script;
  const lines=(kind,...words)=>words.map(line=>{
    const [who,caption]=line.split("　");
    return say(kind,who,caption,{pause:.35});
  });
  const vow="我一定会找到你！哪怕走遍四季！";
  const fold=(n,beats)=>beats.map(b=>({...b,part:n}));
  Seven.add("F1","beacon","去灯塔旁，把昨天的话说完",()=>[
    say("mitts","寻枝",v=>v.order?"说好了，你先说。":"本来是我先说的。你怎么把手套摘了？"),
    act("printHands","那天写在他掌心里的「笨」早就看不见了。","抬头看他"),
    ...lines("quiet","时屿　寻枝，我在车站就认出你了。","寻枝　……那你还让我从名字开始讲？","时屿　嗯。对不起。那天我想，陪你走一趟，再安安静静地走就好了。","寻枝　那现在呢？","时屿　你昨天问我，这十二年怎么过的。我想让你知道。"),
    say("tower","时屿","湖神。请把她忘掉的那一天，还给她。",{request:true,pause:.7}),
    pick("tower","寻枝，你愿意看吗？","consent",["等一下，握住他的手","我想看看"],{who:"湖神",sound:"water",magic:true,action:"回答"}),
    act("joined","","再听一遍",{wait:true,pause:.8,omit:v=>v.consent===1}),
    move("tower","四道水光沿着石槽回到灯下。","亲手触碰水光",.5,{magic:true,touch:true,start:.06}),
    say("tower","","",{lit:true,pause:1.3})
  ]);
  Seven.add("F2","beacon","握紧的手",()=>[
    act("pinky","糖山以后的另一天。我们还是六岁。","拉住小时屿",{small:true}),
    ...scene("child","小寻枝　我想先去看一眼灯塔。","小时屿　你等一等，别一个人上去。我陪你。"),
    move("snowWalk","雪坡上有两行小小的脚印。","再往前走几步",.81,{start:.1}),
    say("fall","","雪沿着斜坡滑下来。",{sound:"paper",pause:1.32}),
    say("dark","","",{pause:.86}),
    say("joined","寻枝","我醒过神，手还紧紧握着他的手。"),
    ...lines("quiet","寻枝　我后面……怎么回去的？","时屿　后面是我看见的。你还想看吗？"),
    act("tower","他的手覆在水面。","点头，听他说",{magic:true})
  ]);
  Seven.add("F3","beacon","在你看不见的十二年里",v=>[
    ...fold(1,[
      move("cupSnow","有事跟湖里说一声。孩子们都知道。","捧住融雪",.49),
      say("cupSnow","小时屿","湖神，求求你。她怎么叫都不醒。",{sound:"water",magic:true,pause:1})
    ]),
    ...fold(2,[
      act("lost","雪粒从指缝之间穿了过去。","再拉一次她的手"),
      ...lines("lost","湖神　她的命已经走到头了。要让她回来，得把你的这一生给她。","小时屿　那我还能看见她吗？","湖神　能。你会变成这座岛上的风，陪她长大。你不能走出这座岛，也抱不了你爸爸妈妈了。","小时屿　那我们说好了，长大还要去好多地方的。","湖神　她十八岁生日那天起，我能给你七天。七天里你们能牵着手走。第七天过完，风也留不住你。你想清楚了吗？"),
      act("lost","……嗯。她醒了要是还怕，能不能先让她忘了这里？","把手松开",{who:"小时屿"}),
      say("cupSnow","湖神","好。我替她收着。",{magic:true})
    ]),
    ...fold(3,[
      ...["南岸","东岸","西岸","北岸"].map((a,i)=>act("search",["两家人举着灯，在湖边喊我们的名字。","他们先在岸边找到了寻枝。她还没有醒来。","爸爸、妈妈，一天又一天还在找我。","一个月过去，寻枝在湖神的庇护下醒了。"][i],"跟着灯去"+a,{side:i})),
      say("search","时屿","他们不知道山上发生了什么。",{side:3})
    ]),
    ...fold(4,[
      act("departure","旧码头。风把一件小外套的袖子吹了起来。","追上那条船",{back:"quay"}),
      move("departure","爸爸把衣服叠在膝上，妈妈伸手压住了袖口。","跟到岛界",.86,{back:"quay"}),
      act("departure","船还在走，岸不再后退。船上没有我。我和寻枝都在岸上，送他们走。","转身，回岛上",{gone:true,back:"quay"})
    ]),
    ...fold(5,[
      move("shore","等船越过岛界，我又从她身边经过。","靠近她",.57,{back:"quay"}),
      say("shore","小寻枝","时屿跟爸爸妈妈一起走了。那……我给他写信。",{back:"quay"}),
      say("shore","时屿","那时湖神才改了岛上人记得的送别。爸爸妈妈已经离岛，他们记得我没找到。只有我还记得山上的事。",{back:"quay"})
    ]),
    ...fold(6,[
      ...[...new Set([0,3,v.first??0])].sort((a,b)=>a-b).map(n=>act("card",n===3?"她在「大」字上又描了两遍。":Letters[n][1],"轻轻吹动第 "+Letters[n][0]+" 张纸角",{number:n,wind:true,sound:"paper",back:"autumn"})),
      say("breeze","时屿","十二次秋天。我只能碰一碰纸角，一封也收不到。"),
      act("breeze","生日前夜。窗口传来一声口哨。","回应她",{sound:"whistle"}),
      say("breeze","时屿","她每次叫我，我都会来。",{reply:true,pause:.85})
    ]),
    ...fold(7,[
      act("printHands","十八岁。再低头，我有了两只手。","合拢十指"),
      say("stationWind","","十点十分。她吹了第一声口哨。",{sound:"whistle",pause:.7}),
      act("stationWind","又一声。这一次，风没动。","拿起车票",{sound:"whistle",pause:.55}),
      say("stationWind","时屿",Tale.ticket.line,{fan:true,sound:"paper",pause:1.4})
    ]),
    ...fold(8,[
      act("photo","我想让他们看一眼我十八岁的样子。","把照片放进家书",{back:"mill",letter:true}),
      say("envelope","时屿","爸，妈。我今年十八岁了。我长得挺高的，应该比爸爸还要高一点。",{back:"mill"}),
      say("envelope","时屿","可惜没能站在你们面前，让你们看看。",{back:"mill"}),
      say("photo","时屿",v=>v.laugh?"照片是寻枝帮我拍的。她站在相机后面学我说话。":"照片是寻枝帮我拍的。她在相机后面，比了一只长着两只左耳的小狗。",{letter:true,back:"mill"}),
      act("envelope","我本来想拍得端正一点，没忍住。","翻过练习纸",{back:"mill",sealed:true,sound:"paper"})
    ]),
    ...fold(9,[
      act("draft","两次我可都答应了。","等她画上第二个勾",{who:"寻枝",marks:1,back:"mill"}),
      say("draft","寻枝","说完我还要听你从六岁讲起。你这些年到底是怎么过的？",{marks:2,back:"mill"}),
      say("draft","时屿","我想装作一个匆匆来过的旅客。翻完十二张才知道，她把每一件小事都攒起来等我。再悄悄走掉，她还会等。",{marks:2}),
      act("tower","这件事，我想先讲给你听。","把手从水面抬起来",{who:"时屿"})
    ])
  ]);
  Seven.add("F4","beacon","下山以后再说",v=>[
    pick("quiet","他还在这里。","embrace",["扑过去抱住他","走一步，握住拿票的手"]),
    say("embrace","","",{pause:1.3}),
    ...lines("quiet","寻枝　那他爸爸妈妈呢？他们一直以为孩子没找回来吗？","湖神　是。我能改动岸上人记得的那次送别。船走远了，我就够不着了。"),
    act("quiet","","转过身，看着他"),
    ...lines("quiet","寻枝　我每年都写。你明明就在边上。","时屿　嗯。","寻枝　我说你是大笨蛋，你也听见了？","时屿　听见了。那一张你写得特别用力。","寻枝　……那你还让我坐下来，陪你等信。","时屿　我以前只能站在你背后看。我想试一回，跟你坐在一起。"),
    ...lines("tower","寻枝　把我的命还给他。还给他，好不好？","湖神　交换已经完成。七天不能延期，也不能再交换一次。"),
    ...lines("quiet","时屿　寻枝，那年你才六岁。你不欠我什么。","寻枝　为什么不早点告诉我？","时屿　我怕你一知道，七天就全用来想怎么救我了。可我没问过你。"),
    say("quiet","寻枝","对。你得问我。",{pause:1.75,resolve:true}),
    say("envelope","时屿","如果能找到我爸爸妈妈，你能不能替我把这封信交到他们手里？",{sealed:true}),
    move("packLetter","放过十二张卡的那一格，正好。","把信和照片扣进包里",.86,{start:.07,carry:true,sound:"paper"}),
    move("mitts","我陪你下山。","重新戴好手套",.72,{start:.15,wear:true,sound:"paper"}),
    move("daylight","一起朝山路走几步。","慢慢走",.28,{start:.86}),
    ...["坐一会儿","分一杯热饮","借我靠一下","一起站起来"].map((a,i)=>act("daylight","",a,{hour:i+1,pause:.75})),
    say("daylight",v.order?"时屿":"寻枝",v.order?"昨天排到我的那句话……":"本来说好我先的。我现在要改一下。",{hour:4}),
    ...lines("daylight","寻枝　等我们下山了再说。","寻枝　等我们下山了，你再好好地告诉我。好不好？","时屿　我原本以为，七天已经很长了。","时屿　可是……怎么这么快啊。").map(b=>({...b,hour:4,pause:1})),
    act("fadeAway","","吹口哨",{expire:true,pause:3.1}),
    act("alone","","放下手，再等一会儿",{pause:1.9,sound:"whistle",call:true}),
    say("alone","湖神","他已经消散了。十二年的思念，还散在这座岛的四季里。若有一天，它们重新聚在一起，你们或许还能相见。我不能向你保证。",{pause:1}),
    act("alone","","站起身，望向四岸",{rise:true}),
    say("alone","寻枝",vow,{last:true,pause:1.75}),
    act("credits","","跳过片尾",{credits:true})
  ]);
  function solo(spot) {
    const bySpot={
      pattern:["一个人转灯",[pick("paperDog","", "spin",["正转","倒转"]),act("lampPair","","收好纸灯",{solo:true})]],
      wheel:["栗子纸袋",[
        move("unfoldBag","纸袋还压在桌角。","沿折痕拆开",.83,{start:.09,stopAtTarget:true,sound:"paper"}),
        act("price","糖炒栗子　小袋三元　大袋五元","叠好纸袋",{sound:"paper"})]],
      stars:["沙洲留影",[act("photo","","收好相片",{letter:true})]],
      roseWindow:["小满的旅行社",[act("window","","放下纸框")]]
    };
    const item=bySpot[spot];
    if(item)return {id:"wander",solo:true,name:item[0],make:()=>item[1]};
  }
  return {solo,vow};
})();
