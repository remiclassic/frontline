import type { BellScript } from './BellScript';

// The dispatches can be opened in any order, even after the last bell.
export const detours:BellScript={
  D01:{
    open:[
      ['Porter','Tickets, please.','wide'],
      ['Captain','Those are folding beds.'],
      ['Porter','Oh. Long night. Can you get me under that trestle? The whole train’s waiting on me.','near'],
    ],
    bridge:[
      ['Captain','Clearing’s ours. Which lever?','pair'],
      ['Porter','Give me a moment. I’m seeing eight lamps.'],
      ['Captain','There are four. Here, give me the stool.','detail'],
    ],
    close:[
      ['Porter','All aboard for the river. I’ll just check the springs on this last one…','near'],
      ['Stage','The first whistle blows. The porter sleeps through it.','quiet','hush'],
      ['Captain','One passenger. Paid in full.'],
    ],
  },
  D02:{
    open:[
      ['Dyer','See the blue on my cuffs? Half of Ashwick’s wearing it this year.','pair'],
      ['Captain','How do we tell which boat’s carrying your blankets?'],
      ['Dyer','My sister stitched me a copy of her pennant. Mind the pins.','detail'],
    ],
    bridge:[
      ['Dyer','That’s her! She can see us from the river.','wide'],
      ['Captain','She’s waving us back. What’s in those courtyards?'],
      ['Dyer','The cordon. They’ve taken the whole dye works.'],
    ],
    crossing:[
      ['Captain','We’ve got the yards. Your sister’s still circling.','wide'],
      ['Dyer','She can’t get a boat through while they hold Mill Bridge. Look, she’s waving again.'],
      ['Captain','I see her. Wave back for me.','pair'],
    ],
    close:[
      ['Dyer','Every blanket on the quay, bone dry. Go on, open one.','detail'],
      ['Captain','It’s yellow.'],
      ['Dyer','Sunshine. My sister thought the shelters could use some.','near','chord'],
    ],
  },
  D03:{
    open:[
      ['Clerk','I hid the families’ leaves in the shift lockers. And then I ate the rota.','near'],
      {ask:'The clerk offers you a corner of damp paper.',replies:[
        ['How much is left?','Clerk','Thursday. And some of the word “Friday”.'],
        ['You kept their names safe.','Clerk','I promised them I would. They’ve got little ones at home.'],
      ]},
      ['Captain','Let’s get past those beacons. We’ll sort out the shifts together.','wide'],
    ],
    bridge:[
      ['Clerk','Three lockers. Three families waiting. I can’t even remember who came in first.','detail'],
      ['Captain','Hang on. Who delivers bread to the night shift?'],
      ['Clerk','My mum! She keeps every receipt.','near'],
    ],
    close:[
      ['Clerk','Mum’s hung all three leaves above the oven. Each family gets a turn to bake.','pair'],
      ['Captain','And you?'],
      ['Clerk','Two rolls in my pocket. She says I’m getting a taste for stationery.'],
    ],
  },
  D04:{
    open:[
      ['Lark','Three sleds took boots to the camps. Only two drivers came back.','wide'],
      ['Captain','How long since you heard from the third?'],
      ['Lark','Since Frostfang called. We tried to go out. The dogs backed into their harnesses.','near'],
    ],
    bridge:[
      ['Lark','The dogs are pulling again. Easy, girls. Easy.','pair'],
      ['Captain','Snow’s filling the tracks. Can we tell which sled never came back?','detail'],
    ],
    close:[
      ['Driver','You found me! Would you hold that end of the line?','wide'],
      ['Captain','Are those your own boots hanging up there?'],
      ['Driver','Aye. Lad at the camp turned up in slippers. We’re the same size.','near'],
    ],
  },
  D05:{
    open:[
      ['Wisp','There. That little wink of light.','wide'],
      ['Captain','Sun on the ice?'],
      ['Wisp','My old geography teacher. She’s up there with the flood charts and Stonemaw’s below her.'],
    ],
    bridge:[
      ['Wisp','The pass is clear. If she can give us a position before the mist rolls in…','wide'],
      ['Stage','Four quick messages flash across the valley.','quiet','hush'],
      ['Wisp','She’s giving us homework. I knew she would.','near'],
    ],
    close:[
      ['Surveyor','Come see where we’ve put the charts. All along the school wall, down low.','pair'],
      ['Wisp','You’ve marked my old desk.'],
      ['Surveyor','I marked the high shelf you climbed onto to see the stars. I knew about that.','near'],
    ],
  },
  D06:{
    open:[
      ['Rivet','That bucket was dry when we got in the boat.','detail'],
      ['Captain','That’s the second one you’ve tipped over the side.'],
      ['Rivet','Third. We need resin. The cordon scattered our stores all over the jungle.','wide'],
    ],
    bridge:[
      ['Rivet','Got samples from all three crates. Someone’s switched every last label.','detail'],
      {ask:'Rivet holds out a sticky paw.',replies:[
        ['How did you test it?','Rivet','I’ll show you as soon as I can put this spoon down.'],
        ['Want me to take a look?','Rivet','Yes, please. The skiff’s making that little gargling sound again.'],
      ]},
    ],
    close:[
      ['Captain','Dry as a bone. You’ve left a pawprint in the patch.','detail'],
      ['Rivet','That’s my signature.'],
      ['Captain','Put one on the other side. The river crews will want to know who built her.','pair'],
    ],
  },
  D07:{
    open:[
      ['Grower','We press a whole hillside of olives through that cloth. Bring it back in one piece.','wide'],
      ['Oak','It’ll cover every table in the kitchen yard. How do we lift it?'],
      ['Grower','Carefully. My mother will be watching from her balcony.','near'],
    ],
    bridge:[
      ['Grower','Look at that. All four corners up together.','detail'],
      ['Oak','Cloudberry’s ready. We’ll need the terraces clear, then the road to Cape Battery.'],
      ['Grower','Blue shutters on your left. Give Mum a wave.','wide'],
    ],
    close:[
      ['Oak','First supper under the awning. It’s raining and the soup’s still thick.','pair','chord'],
      ['Grower','I’m here for the cloth.'],
      ['Grower','Oh, move over. The olives can wait.','near'],
    ],
  },
  D08:{
    open:[
      ['Saltwright','If you can get these six sacks to Pearl Fort, we can put up a month’s fish for Graft.'],
      ['Captain','The water’s coming over the rail.','wide'],
      ['Saltwright','Which is why I’m still standing on the pier.','pair'],
    ],
    bridge:[
      ['Saltwright','That’ll do. Give me a hand aboard.','near'],
      ['Captain','You’re coming too?'],
      ['Saltwright','Someone’s got to show you the buoy. After that, follow the pier lights to the fort.','wide'],
    ],
    close:[
      ['Captain','That’s a lot of silver hanging up in there.','wide'],
      ['Saltwright','Smell the woodsmoke? My sister in Graft will know who sent it.'],
      ['Saltwright','We grew up over a smokehouse. Took us years to get it out of our coats.','quiet'],
    ],
  },
  D09:{
    open:[
      ['Singer','We used to call the runners from these steps. I could sing it with my eyes shut.','wide'],
      ['Captain','Do you want to try?'],
      ['Singer','I can’t hear myself. Can you hold the courtyard a little longer?','near'],
    ],
    bridge:[
      ['Stage','Fourteen seconds pass. Snow slides off the choir roof.','quiet','hush'],
      ['Singer','I’ve got the first part. My brother always sang the end.','near'],
      {ask:'The singer leaves you half the page.',replies:[
        ['I can count you in.','Singer','Use your fingers. I have to watch my brother’s part.'],
        ['I’m a terrible singer.','Singer','So’s my brother. You’ll sound just right.'],
      ]},
    ],
    close:[
      ['Captain','Should we sing it again?','pair'],
      ['Singer','Shh. Hear those feet on the river steps?'],
      ['Singer','That’s the part I like best.','quiet','chord'],
    ],
  },
  D10:{
    open:[
      ['Potter','Everyone’s bringing beds. Who’s bringing a roof?','pair'],
      ['Captain','How many tiles can you make?'],
      ['Potter','With the whole guild? A street by morning. Get us through those gates to High Keep.','wide'],
    ],
    bridge:[
      ['Potter','Hear that fountain? We can mix the first batch right here.','wide'],
      ['Captain','Four cups, you said. Which jug?'],
      ['Potter','Ah. My apprentice has taken the measuring cup home for his goldfish.','detail'],
    ],
    close:[
      ['Potter','One oak leaf, pressed into the clay. Set this tile over the door.','detail'],
      ['Captain','Will anyone see it from the street?'],
      ['Potter','Someone will climb up there to mend it in fifty years. It’s for them.','quiet'],
    ],
  },
  D11:{
    open:[
      ['Driver','Five skins of water. I need one left when we reach the river.','detail'],
      ['Captain','You know there’s water in the river?'],
      ['Driver','I know what’s in it this week. Leave me one. Please.','near'],
    ],
    bridge:[
      ['Driver','That route’ll do for the cart. Now, where’s the caravan gone?','wide'],
      ['Captain','They move the stops whenever the cordon gets close. We’ll have to follow them one by one.'],
    ],
    close:[
      ['Stage','The driver kneels and empties the last skin around a little tree.','detail'],
      {ask:'A strip of caravan cloth flutters from its only branch.',replies:[
        ['All that way for one tree?','Driver','The first bit of shade on this road. Give it a few years.'],
        ['Who planted it?','Driver','The last driver. I promised her I’d keep it going.'],
      ]},
    ],
  },
  D12:{
    open:[
      ['Laundress','We carried every dry sheet in town up to the roofs. Then the street signs washed away.','wide'],
      ['Captain','If I showed you the roofs from above, could you pick yours out?'],
      ['Laundress','I spent six hours up there with a basket on my back. Try me.','near'],
    ],
    bridge:[
      ['Laundress','Fire Station. That’s our roof.','detail'],
      ['Captain','We’ll check all three sites on the way and meet your cart at the station.'],
      ['Laundress','I’ll bring the big cart. You can walk beside it and catch what falls off.','wide'],
    ],
    close:[
      ['Clover','I went down to the shelters to count beds. Half the sheets are up at the windows.','wide'],
      ['Laundress','Those are curtains.'],
      ['Laundress','First time in days anyone’s been able to pull one shut.','quiet','chord'],
    ],
  },
};
