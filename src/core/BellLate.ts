import type { BellScript } from './BellScript';

export const late:BellScript={
  '09':{
    open:[
      ['Stage','Shattered Coast   ·   Third day of the thaw','wide','chord'],
      ['Rivet','That launch just rolled. I’ve got three heads above water.','wide'],
      ['Senn','Four. There’s a paw through the cabin window. All posts, hold until the pilots are clear.','near'],
      ['Stage','A fourth wet coat lands on deck. Someone starts laughing.','quiet','hush'],
      ['Rivet','Our surveyor. Swallowed half the coast and he’s still trying to give me bearings.','pair'],
      ['Captain','Get him warm. I’ll mark the old survey post at the mouth of Nell’s channel.','detail']
    ],
    bridge:[
      ['Rivet','There’s the post. I’ve got the tube. He’ll open it for us at the Salt Stores.','detail'],
      ['Senn','Last pilot’s ashore. The truce ends here.'],
      {ask:'Senn is still on the line.',replies:[
        ['You could see one paw from up there. Can you see Graft?','Senn','Yes. And from my other window I can see the school in the first town below.'],
        ['What would it take to stop you?','Senn','A working wheel, two empty sites and a gauge I can read with my own eyes.']
      ]},
      ['Rivet','We’re a long way from the Stores. Take the Otter. I’ll keep him talking.','wide']
    ],
    close:[
      ['Rivet','He kept apologising for the smudge. Took me a minute to see what he’d drawn.','detail'],
      ['Captain','That’s the broken wheel. Can we get another made?','pair'],
      ['Rivet','Ask whoever stamped the hub. Pass me your sleeve. Dry bit.'],
      ['Captain','Blackhammer Works. I thought they’d closed years ago.','near']
    ]
  },
  '10':{
    open:c=>[
      ['Ash','We buried that mould under the loading yard. I was the last one out.','wide'],
      ['Captain','Think you can find it?'],
      ['Ash','See the little dent in the crane? I was the last one to drive that, too.','near'],
      c.train==='printers'
        ?['Captain','The printers got here before us. They’ve marked a lane right under your dent.']
        :['Captain','Your millwrights made the express. They brought a whole relief crew to help us dig.']
    ],
    // The crew recovers the pattern even when the player loses the yard.
    bridge:c=>[
      ['Ash','The press crew got the bed out in nine pieces. Same number we buried.','detail'],
      c.train==='printers'
        ?['Ash','Printers inked the first bend and set it in place. Look at that lovely clean edge.']
        :['Ash','Millwrights saved me a tin of wax. We can pour it over and over till we get it right.'],
      ['Captain','How will I know?','pair'],
      ['Ash','Hold your paw under the far end. You’ll know.']
    ],
    close:[
      ['Captain','Ow.','near'],
      ['Ash','There. See the letters coming up? Crown Cut. Six marks.','detail'],
      ['Nell','Nine coming down. Where am I supposed to put the other three?'],
      ['Ash','That bit of the survey went into a banner. The ridge watchers sewed it in.'],
      ['Nell','Wisp? If you’re listening, we need a lift.','wide']
    ]
  },
  '11':{
    open:[
      ['Wisp','Acorn bet me a pastry he could run up to Greywatch before we could fly there.','wide'],
      ['Captain','How far ahead is he?'],
      ['Wisp','He’s back. Wants to borrow a compass.','pair'],
      ['Wisp','Our lookout’s up on one of these roofs. I sketched them facing south, before the fog.','detail']
    ],
    bridge:[
      ['Wisp','There she is. Two flashes. She’ll meet us at the fort if we can get her off that ridge.','wide'],
      {ask:'Wisp folds the sketch small enough to fit inside a glove.',replies:[
        ['Who taught you to read those flashes?','Wisp','She did. I was seven. For a year she let me think the stars were answering.'],
        ['Any sign of Acorn?','Wisp','That little speck waving both arms at Goat Market. He’s going to claim he won.']
      ]},
      ['Captain','Start at the market, then. Let’s give him a ride up.','pair']
    ],
    close:[
      ['Wisp','She pulled a gold thread out of her cuff and made me promise I’d bring it back.','detail'],
      ['Clover','Gold rush. Same stitch as the royal standard over Crown Hall.'],
      ['Captain','Tell Rowan we’re going to Kingsfall.','pair'],
      ['Wisp','He’s already sent a rider. How did he know which banner?','near','hush']
    ]
  },
  '12':{
    open:[
      ['Clover','“Return the standard to me unopened.” He’s underlined that last word twice.','detail'],
      ['Captain','How many gates between us and Crown Hall?'],
      ['Clover','Three. If I’d known we were going to all this trouble for a bit of sewing…','wide'],
      ['Captain','You’d have brought a letter knife.'],
      ['Clover','Left pocket.','pair']
    ],
    bridge:[
      ['Clover','Hold the hem up to the window. There’s a whole street in there.','detail'],
      ['Nell','That’s our street. See the funny bend? We built round a pear tree.','near'],
      ['Clover','Two outlets under the fold. Orchard and rail yards, three marks each.'],
      ['Nell','Read the word across my house. When did they stamp it vacant?'],
      ['Captain','Lay it all out. I want to know which came last.','pair']
    ],
    decision:[
      ['Stage','The chip in the wax fits the seal you carried from Oakheart.','detail','knock'],
      ['Rowan','I remember that tree. I had to duck to get in your front door.','near'],
      ['Nell','You sat in my kitchen. You told us neither army would come for our children.'],
      ['Rowan','You asked me to take your names off the draft rolls. I took the road off the survey, too.'],
      ['Nell','And wrote “vacant” where we lived.','quiet','hush'],
      {ask:'Rowan takes his paw off the page.',replies:[
        ['Did you know where the river would go?','Rowan','I trusted the Cut. I never went back to see if that wheel still turned.'],
        ['You let me carry your seal all this way. Why?','Rowan','It could open every gate for you. I hoped you’d get there before you knew what I’d done.']
      ]},
      ['Rowan','I can put this right. If I write to the Assembly tonight—','pair'],
      ['Nell','You’ve written quite enough about us. Captain, who gets that page?','near']
    ],
    close:c=>c.seal==='public'?[
      ['Captain','Cover every address. Leave his name.','detail'],
      ['Rowan','There’s room below it. I’ll sign again.'],
      ['Nell','Make me a copy. I want the first person through the Assembly doors to be carrying it.','pair']
    ]:[
      ['Captain','The original goes to Graft. Your council decides who sees it.','pair'],
      ['Nell','I’ve spent nine years asking to see this page. It’s so thin.','quiet'],
      ['Nell','My runners know a way across the river. We’ll get you to the Assembly.']
    ]
  },
  '13':{
    open:c=>[
      ['Stage','The capital   ·   Fourth morning','wide','chord'],
      c.seal==='public'
        ?['Clover','That Karst patrol read Rowan’s order out loud. Then they stepped aside.','wide']
        :['Clover','Nell’s runners have the crossing. Follow the scarves tied to the rail.','wide'],
      ['Captain','Can the Assembly clear both the orchard and the yards?'],
      ['Clover','As soon as every household signs. Fen’s the last one. The medical truck’s stuck.','pair'],
      ['Fen','I can hear you. If you’ve got time to gossip, I’d love a push.','near']
    ],
    bridge:[
      ['Fen','They offered to help me walk the last two steps so I could have a star.','near'],
      ['Clover','You told them to mind their own feet.'],
      ['Fen','Took four of them to carry me in. You got a mark for that?','pair'],
      ['Clover','Leave a space. I’ll think of one. Captain, check my figures before they take the book.','detail']
    ],
    close:[
      ['Nell','The Assembly’s given us the order. Orchard, call in.','wide'],
      ['Bramble','Everyone’s up the hill. I’ve got the last gate shut.'],
      ['Nell','Rail yards?'],
      ['Timber','Last porter’s across. We left the kettle on.','pair'],
      ['Stage','The windows rattle. Grey flakes settle on the open book.','quiet','knock'],
      ['Rivet','That’s ash. The ground’s moving under the Cut.']
    ]
  },
  '14':{
    open:[
      ['Ash','I can cast your wheel if you bring me fire amber. There’s a seam under the temple.','wide'],
      ['Rivet','And while you’re there, take these. One sheet of glass for each survey.','detail'],
      ['Captain','You’re sending me into an eruption with two sheets of glass?'],
      ['Rivet','I’ve wrapped them in your good shirt.','pair']
    ],
    bridge:[
      ['Rivet','Hand me the impressions. Easy. There’s still some sleeve stuck to that one.','detail'],
      ['Captain','Has the whole channel shifted?'],
      ['Rivet','Parts of it. Hold both sheets to the light. Show me where the water can still get through.','pair']
    ],
    close:[
      ['Ash','Twinfang. Get the wagon round to the quarry road. The wheel’s ready.','wide'],
      ['Rivet','Look at that spindle. Open the rail gate and the orchard gate shuts. We only get one.','detail'],
      {ask:'Bramble is wrapping a small branch in a wet cloth.',replies:[
        ['Which tree did that come from?','Bramble','The oldest. It gives terrible apples. My mum used to say they made you grateful for the rest.'],
        ['What happens if we lose the railway?','Bramble','We’ll have apples and no way to send them. Unless Rivet still has that old ferry.']
      ]},
      ['Bramble','Here. Keep this damp for me. I’ve got to help Timber load up.','near']
    ]
  },
  '15':{
    open:c=>[
      ['Timber','Listen to those planks. That’s the sound a bridge makes when it’s had enough.','wide'],
      c.repair==='mast'
        ?['Wisp','Ironwood can see you from the mast. I’ve got scouts on the far bank.']
        :['Fern','Last supply truck just came over Alder Bridge. You’ve got a spare set of wheels.'],
      ['Captain','What if we take the wagon round?','pair'],
      ['Timber','Draw me a road that still joins up when the middle drops out.','detail']
    ],
    bridge:[
      ['Timber','Through the shallows. That’ll do it. I’m going to need a ferry builder.','pair'],
      ['Rivet','Say that last bit again. Slowly.'],
      ['Timber','You heard me. Get up here.','near'],
      ['Captain','Keep the road open behind them. The rest of us have to get home, too.','wide']
    ],
    close:[
      ['Timber','Captain? The sun’s gone out.','wide'],
      ['Stage','Five iron fingers uncurl above the pass. One by one, they settle in the road.','quiet','knock'],
      ['Rivet','All that way to deliver a wheel. And it fits in the palm of its hand.','detail'],
      ['Timber','Deck wants to know who’s walking the Colossus up to the dam.'],
      ['Captain','Pass me the line.','near','chord']
    ]
  }
};
