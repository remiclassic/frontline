import type { BellScript } from './BellScript';

export const early:BellScript={
  '02':{
    open:[
      ['Clover','Quick, before the rain gets to it. Let me read your sleeve.','pair'],
      ['Captain','My sleeve?'],
      ['Clover','You leaned on Fen’s invoice. That’s the last of the ink.','detail'],
      ['Acorn','The clerk hid a dry copy across the canal. He scratched the way there on his plate.'],
      ['Acorn','I tried walking it. Got wet twice.','near'],
    ],
    bridge:[
      ['Acorn','Silk Exchange! I bet he tucked it inside a roller. My aunt used to hide my presents there.','wide'],
      ['Clover','Karst patrol on Printer Street. They’re searching every shop.'],
      {ask:'Acorn looks down at the canal.',replies:[
        ['How’s your swimming?','Acorn','Better than your handwriting. I’ll show you the shallows.'],
        ['Can we trust this clerk?','Acorn','He gave up a dry hiding place for somebody else’s mail. I do.'],
      ]},
      ['Captain','We’ll take back the street. Get me half a minute at the Exchange to find that roller.'],
    ],
    close:[
      ['Clover','Fen paid for nine stations on this sheet. I count eight.','detail'],
      ['Captain','Lift it up to the light.'],
      ['Clover','Oh. Somebody cut the ninth one out. Even took the full stop.','near'],
      ['Acorn','One delivery mark left. Chapel at Ravenspike.'],
      ['Wisp','I can get you there. How are you with heights?','wide'],
    ],
  },
  '03':{
    open:[
      ['Captain','Wisp, you said you could land us at the chapel.','wide'],
      ['Wisp','I said I could get you there.'],
      ['Captain','Is that it? The one with no roof?','pair'],
      ['Wisp','Used to be blue. I could see it from home.'],
      ['Wisp','Get the bell book out of there, will you? It’s been calling since we left the ground.','near'],
    ],
    bridge:[
      ['Wisp','Our patrol got the book. Put your ear here.','detail'],
      ['Captain','Three notes.'],
      ['Wisp','Four beats. Someone holds their breath on one. Every time.','quiet'],
      ['Captain','Leave a space.'],
      ['Wisp','Yes. Now tell them we’re listening.','near'],
    ],
    close:[
      ['Stage','An answering knock shakes a folded timetable out of the binding.','detail','knock'],
      ['Clover','“By order of Prefect Senn. Release the meltwater at fourth dusk.”'],
      ['Captain','Where’s he sending it?'],
      ['Clover','“Upper basin. Vacant.”','near'],
      ['Wisp','There’s a call log on the back. Someone tried to ring the dam through Ironwood eleven times.'],
      ['Captain','Get us to Ironwood. I’ll take the twelfth.','wide'],
    ],
  },
  '04':{
    open:[
      ['Fern','You want to pick up a call here? We’ll have to take the relay back first.','wide'],
      ['Captain','Where’s your camp?'],
      ['Fern','You’re leaning on the mess hall, the infirmary and six beds.','pair'],
      ['Captain','It’s a truck.'],
      ['Fern','Exactly. Find me somewhere to pitch.'],
    ],
    bridge:[
      ['Fern','Good ground. We can set up there and work our way up to the relay.'],
      ['Captain','How long do you need?'],
      ['Fern','Give me a minute up there and I’ll get you one call.','near'],
      ['Fern','After that I’ve got a broken mast, a bridge coming apart and one crew between them.'],
    ],
    decision:[
      ['Stage','The field phone rings a twelfth time.','detail','call'],
      ['Captain','IRONWOOD HERE. CAN ANYONE HEAR—'],
      ['Nell','Stop shouting. You’re right here against my cheek.','near'],
      ['Nell','My name’s Nell. I keep the bell in Graft. Have you got the flood map?'],
      ['Captain','I’ve got a basin here. It says “vacant”.'],
      ['Nell','Put your finger on the V. That’s our school. See the little t at the end? That’s my house.','detail'],
      {ask:'The line crackles. There’s time for one question.',replies:[
        ['Can you get everyone out?','Nell','We’ve carried the beds up to chapel ridge. There’s shelter for one night.'],
        ['Did we get your reply right?','Nell','You left the space. I’ve been ringing that call for days. You’re the first.'],
      ]},
      ['Nell','Find Bramble. Ask for the orchard ledger. I want Senn to know how many doors he’s drowning.'],
      ['Fern','Captain? The crew’s packed. We can keep that line open or get the carts across.','wide'],
    ],
    close:c=>c.repair==='mast'?[
      ['Captain','Mend the mast. Nell, you’ll have a line all the way to camp.','pair'],
      ['Nell','Can I ring at night?'],
      ['Captain','Any hour you like.'],
      ['Nell','Good. Bramble’s an early riser. I’ll have him waiting for you.','near'],
    ]:[
      ['Captain','Alder Bridge. We need those carts.','pair'],
      ['Fern','We’ll lose the long line. Nell, what do you want on the first one over?'],
      ['Nell','Blankets. And tell Bramble to send a jar of that bitter jam.'],
      ['Nell','The little ones hate it. Means I get some.','near'],
    ],
  },
  '05':{
    open:[
      ['Bramble','I kept the ledger in the dry loft.','wide'],
      ['Captain','Where’s the loft?'],
      ['Bramble','Mostly in the pond.','quiet'],
      ['Lark','Razorback did that yesterday. He’s still in the grove. I’ve got three volunteers.'],
      ['Captain','Make it four.'],
    ],
    bridge:[
      ['Ash','Easy now. The paper’s coming off in strips, but I can lift the ink in one piece.','detail'],
      ['Bramble','Mind that smudge in the corner.'],
      ['Ash','I can clean it up.'],
      ['Bramble','Please don’t. It’s my mother’s thumbprint.','near'],
      ['Clover','Two sets of figures here. Which one do we send to the dam?'],
    ],
    close:[
      ['Clover','Forty-three households. How do you lose a whole village on a map?','pair'],
      ['Bramble','Draw the road as far as the bridge. Then put down the pen.'],
      ['Captain','That brand on the cover. I’ve seen it somewhere.','detail'],
      ['Bramble','Rivet’s lock register. You can leave a village off a map. Try leaving it off a ferry run.'],
    ],
  },
  '06':{
    open:c=>[
      ['Rivet',c.repair==='mast'?'Hear that? Nell’s calling out every landing on the marsh. Bless that mast of yours.':
        'First truck over Alder Bridge brought enough rope to tow a mountain. Much obliged.','wide'],
      ['Timber','Rivet, why’s your ferry leaning on the wall?'],
      ['Rivet','Resting.','near'],
      ['Rivet','Here, Captain. Show him on the model how she floats when the two locks are level.','detail'],
    ],
    bridge:[
      ['Rivet','There. Level as a supper plate. Get in.','wide'],
      {ask:'Timber has one foot on the boat.',replies:[
        ['Timber, time the crossing.','Rivet','And put down the right time this year.'],
        ['I’ll get in first.','Timber','Aye, you do that. I’ll be right behind you with a bucket.'],
      ]},
      ['Captain','Bell Tower, Lantern Bridge, then Drowned Priory. Anyone seen the survey crew?'],
      ['Rivet','They left a gauge aboard. I’ve been hoping they’d come back to tell me it’s broken.','near'],
    ],
    close:[
      ['Rivet','See that scratch? That’s how high they reckon the water will come.','detail'],
      ['Captain','Nine marks. How high’s your window?'],
      ['Rivet','Seven.','quiet','hush'],
      ['Timber','There’s a caravan ticket behind the gauge. Survey party to the Hollowlands.'],
      ['Rivet','Timber? Give us a hand getting the beds upstairs before we go.','pair'],
    ],
  },
  '07':{
    open:[
      ['Clover','The paymaster wants silver. Says I could buy a lot of bandages with a bar of it.','wide'],
      ['Captain','How many?'],
      ['Clover','Here? None. I want the survey caravan’s medicine.'],
      ['Captain','Six parcels in one pannier. Can you read the rest of the tally?','detail'],
      ['Clover','Just the weight. Fourteen kilos. We can work it out.'],
    ],
    bridge:[
      ['Clover','That’s our caravan. Bank what you can and call for a ride out.','pair'],
      ['Captain','I thought you wanted every last parcel.'],
      ['Clover','I want you back. In one parcel, if you can manage it.','near'],
    ],
    close:[
      ['Clover','Your bag’s still rustling. There’s something sewn into the lining.','detail'],
      ['Captain','Two freight slips. Millwrights and printers. Both bound for Switchback.'],
      ['Oak','Captain, if you’re coming up here, bring a bowl.'],
      ['Captain','Oak, you took an entire cupboard.'],
      ['Oak','Yes, Captain. And if you’re coming up here, bring a bowl.','near'],
    ],
  },
  '08':{
    open:[
      ['Stage','Graft   ·   Second evening of the thaw','wide','chord'],
      ['Fen','Well? Did it work?','near'],
      ['Captain','Fen? I’ve carried your leaf all the way from Oakheart.'],
      ['Fen','You’re here. That’s a yes. Now, Oak, who’s short a bowl?'],
      ['Oak','Forty-two places. Every last one full.','detail'],
      ['Fen','Did you count the one serving?'],
      ['Captain','Nell. Take mine. I’ll do the next round.','pair'],
      {ask:'For the first time you can see the face behind the voice.',replies:[
        ['You sounded taller on the phone.','Nell','I stand on a box for official calls.'],
        ['I nearly missed that first knock.','Nell','I had a whole drawer of spoons ready. You’d have heard the second.'],
      ]},
      ['Nell','Here’s the station board. Get the clinic train out and we can free up a carriage.','near'],
    ],
    bridge:[
      ['Oak','Clinic train’s rolling. Do I pack lunches for the walk?','wide'],
      ['Nell','One from every house is going to the Assembly. Fen, you’re riding with the medics.'],
      ['Fen','I can walk.'],
      ['Nell','You can hop. Captain, get the Express to the siding at Switchback. We’ll meet you there.','pair'],
    ],
    crossing:[
      ['Captain','That’s one crew at the junction. Timber, how far back is the other truck?','wide'],
      ['Timber','I can see its roof.'],
      ['Timber','Trouble is, I could see it in exactly that spot when you came round the bend.','near'],
      ['Captain','Hold the Express. We’re going back for them.'],
    ],
    decision:[
      ['Timber','Both crews here. One express connection to Blackhammer Works.','wide'],
      ['Clover','Millwrights could have the works running by morning.'],
      ['Clover','Printers reckon they can pull a clean plan of the old drains.'],
      ['Captain','Who takes the other crew?'],
      ['Timber','I’ll drive them. Train’ll beat me there. Don’t tell Rivet.','near'],
    ],
    close:c=>[
      ['Timber',c.train==='printers'?'Printers aboard. Mind the ink on the seats. I’ll get the millwrights there.':
        'Millwrights aboard. Left a seat up front in the truck for the printer with the bad back.','wide'],
      ['Nell','Prefect Senn? I’ve just read you a name from every house in Graft. Can you hear me?'],
      ['Senn','Nell. I heard all forty-three.','near'],
      ['Nell','Then call it off.'],
      ['Senn','I have eight towns below you.'],
      ['Senn','Release confirmed. Fourth dusk.'],
      ['Stage','A pen scratches across the paper. For a long time, no one speaks.','quiet','hush'],
      ['Stage','Nell draws a second river on the steamed glass.','detail'],
      ['Nell','Where did the old survey start?'],
      ['Captain','Out by the lights. Right on the coast.','wide'],
    ],
  },
};
