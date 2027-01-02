// Who wants a ride and what needs moving: the numbers and the words. The rules are in jobs.js.

/*
 * Passenger numbers
 *   time   how many times the expected ride they can stand before patience runs out by itself
 *   sway   cornering and braking, m/s², that they put up with
 *   upset  patience lost per second for each m/s² over that
 *   hit    patience lost in a full-speed crash
 *   fast   km/h above which they get nervous (0 = never)
 *   thrill patience won back by near misses and slides
 *   horn   patience lost to every toot too many; below zero, they enjoy it
 *   faces  who it is this time: [name, [figure, variation, metres along], ...]
 */
export const PEOPLE = {
  student: {
    who: 'Late student', wants: 'Fast!', color: '#4aa3ff', faces: [['Omkar', ['student', 0, 0]], ['Tanvi', ['salwar', 0, 0]], ['Rohit', ['shirt', 1, 0]]],
    time: 1.75, sway: 99, upset: 0, hit: 9, fast: 0, thrill: 5, horn: 0,
    say: {
      hail: ['Exam in ten minutes! Jaaycha ka?', 'I overslept. My exam did not!', 'College, quick! They lock the gate!'], start: ['Chala, lavkar! Fast!', 'Go go go! I will revise on the way.'], near: ['Ek number, dada!', 'So close!', 'Best driver in Pune!'], slide: ['Wooohoo!', 'Do that again!'],
      hit: ['Arre! My notes!', 'Never mind, keep going!'], slow: ['Dada, my grandmother walks faster.', 'Is this the scenic route?'], low: 'I will fail. I will actually fail.', horn: ['Louder!'],
      3: ['Made it! You are a legend.', 'Two minutes early! That is a first.'], 2: 'Just in time. Thanks, dada!', 1: 'The exam has started…', 0: 'I could have run there faster!',
    },
  },
  guruji: {
    who: 'Late for a puja', wants: 'Quickly, but softly round corners: the kalash is full', color: '#ffa94d', faces: [['Joshi Guruji', ['warkari', 0, 0]], ['Kelkar Guruji', ['kurta', 2, 0]]],
    time: 3.1, sway: 5.6, upset: 3.2, hit: 26, fast: 0, thrill: 0, horn: 5,
    say: {
      hail: ['Three pujas before lunch. The first one began already.', 'The muhurta is at eleven sharp. It does not wait.'], start: ['Shubham bhavatu. Now, quickly!', 'Ganpati first, then second gear.'], sway: ['The holy water is on my dhoti!', 'Slowly, the coconut is loose!'], bump: ['Arre, the kumkum!'], hit: ['Hari Om! What was that?'], slow: ['Even the planets move faster.'], low: 'They have started with somebody else.', horn: ['The bell is for the temple.'], calm: ['Peaceful. Like a proper mantra.'],
      3: 'Exactly on the muhurta! Have a modak.', 2: 'They kept the fire warm for me.', 1: 'I will do the short version.', 0: 'I am chanting about you now. Not kindly.',
    },
  },
  cousin: {
    who: 'First time in Pune', wants: 'Slowly: there is so much to see', color: '#63e6be', faces: [['Cousin from Nagpur', ['shirt', 2, 0]], ['Mami from Latur', ['sari', 2, 0]], ['Two cousins from Akola', ['salwar', 2, 0], ['shirt', 1, 1]]],
    time: 6, sway: 5.4, upset: 3, hit: 26, fast: 58, thrill: 0, horn: 0,
    say: {
      hail: ['Is this the real Pune? With the real signboards?', 'Show me everything! Except the traffic.'], start: ['Is that Shaniwar Wada? No? Is that?', 'Slowly, dada, I am making a list.'], fast: ['I missed that one! What was it?', 'Too fast! It is all a blur!'], sway: ['My camera is on the floor!'], bump: ['Is this road also historical?'], hit: ['Is this normal here?'], low: 'In Nagpur we have straight roads.', horn: ['Everyone is so friendly!'], calm: ['So many people on two wheels!', 'Even the shops close to sleep? Wonderful.'],
      3: 'Best tour ever! And you did not even talk much.', 2: 'I saw half of it.', 1: 'I saw mostly the dashboard.', 0: 'The bus has windows too, you know.',
    },
  },
  aaji: {
    who: 'Everybody\'s grandmother', wants: 'Smooth and slow', color: '#7fd06a', faces: [['Sushila Aaji', ['aaji', 0, 0]], ['Kamal Aaji', ['aaji', 2, 0]], ['Aaji and Ajoba', ['aaji', 0, 0], ['kurta', 1, 1]]],
    time: 7, sway: 4.4, upset: 4, hit: 34, fast: 62, thrill: 0, horn: 3,
    say: {
      hail: ['Beta, will you drive nicely?', 'To my sister\'s. She thinks taxis are dangerous. Prove her wrong.'], start: ['Savkash, hā. No hurry at all.', 'Both hands on the wheel, beta.'], sway: ['Savkash!', 'Aga bai! My bangles!', 'Is this a rickshaw or a swing?'], bump: ['Oof! My back!', 'Did you find every pothole?'],
      hit: ['Are bapre!', 'Who gave you a licence?'], fast: ['Is something chasing us?', 'Slowly, beta, slowly!'], low: 'I am telling your mother.', horn: ['Why the noise? Nobody is deaf.'], calm: ['Now this is driving.', 'Such a good boy.'],
      3: ['Very nice! Here, take a laddu.', 'I will ask for you by name.'], 2: 'Fine, fine. Eat something, you look thin.', 1: 'Next time I take the bus.', 0: 'Enough, beta! No laddu for you!',
    },
  },
  office: {
    who: 'On an important call', wants: 'Quickly and quietly: he is on a call', color: '#ffb03a', faces: [['Mr. Kulkarni', ['office', 0, 0]], ['Mr. Bhosale', ['office', 1, 0]]],
    time: 2.5, sway: 7, upset: 3.5, hit: 20, fast: 0, thrill: 0, horn: 7,
    say: {
      hail: ['Yes, yes, I am nearly there… Jaaycha ka?', 'Hello? I am in the lift, boss. (Taxi!)'], start: ['Two minutes away, boss. (Drive!)', 'Yes sir, I can see the building. (Which way?)'], sway: ['Sorry sir, it is the network.', 'I dropped my phone!'], bump: ['That noise? Construction, sir.'],
      hit: ['No sir, that was not a crash.', 'Careful! This is my good shirt!'], slow: ['They have started without me.'], near: ['I saw nothing.'], low: 'I am emailing the taxi union.', horn: ['Shh! I am on a call!'],
      3: 'On time! Keep the change.', 2: 'Hmm. Acceptable.', 1: 'My boss heard everything.', 0: 'Enough! An app cab would be there by now.',
    },
  },
  rules: {
    who: 'Knows every traffic rule', wants: 'By the book: under 50, no crashing, no horn', color: '#74c0fc', faces: [['Deshpande Kaka', ['kurta', 1, 0]], ['Retired Judge Limaye', ['kurta', 3, 0]]],
    time: 5.5, sway: 5.4, upset: 3.4, hit: 36, fast: 52, thrill: 0, horn: 9,
    say: {
      hail: ['I shall sit in front, and I shall be watching.', 'I have written 214 letters about taxis. Do not be the 215th.'], start: ['Mirror. Signal. Then you may proceed.'], sway: ['Rule 14: a passenger is not laundry.', 'I am writing that down.'], bump: ['I will write to the corporation about that.'], hit: ['Rule 1! That was rule 1!'],
      fast: ['The limit exists for a reason!', 'Fifty means fifty.'], low: 'What is your badge number?', horn: ['Silence zone! Everywhere is a silence zone!'], calm: ['Correct.', 'Quite correct.'],
      3: 'Flawless. I have nothing to complain about. How annoying.', 2: 'Two small remarks. I will post them to you.', 1: 'Expect a letter.', 0: 'This will be letter number 215.',
    },
  },
  vlogger: {
    who: 'Live to nine followers', wants: 'Fast and wild: near misses and slides', color: '#f06595', faces: [['Neha', ['salwar', 1, 0]], ['Vicky', ['shirt', 4, 0]]],
    time: 1.6, sway: 99, upset: 0, hit: 8, fast: 0, thrill: 7, horn: -2,
    say: {
      hail: ['Hey guys! We are taking a RANDOM taxi!', 'Dada, do something crazy. I need content.'], start: ['And we are LIVE!', 'Smash that like button. Not that car!'], near: ['Did you SEE that, guys?', 'Eleven followers!'], slide: ['CINEMATIC!', 'Slow motion! Slow motion!'], hit: ['That is the thumbnail!', 'We are fine, guys!'],
      slow: ['Guys, this is… a traffic video now.'], low: 'I am losing followers. Both of them.', horn: ['Say hi to the subscribers!'], 3: 'We are TRENDING! In Kothrud!', 2: 'I can edit that. Thanks!', 1: 'I will use old footage.', 0: 'Cut! CUT! One star, guys. ONE.',
    },
  },
  sleeper: {
    who: 'Home from the night shift', wants: 'Softly: do not wake him', color: '#9775fa', faces: [['Amit, asleep', ['shirt', 3, 0]], ['Sachin, asleep', ['shirt', 0, 0]]],
    time: 5, sway: 4.9, upset: 3.8, hit: 34, fast: 0, thrill: 0, horn: 14,
    say: {
      hail: ['Take me… hmm? Yes. Home. Zzz.', 'Twelve hours of tickets. Wake me when… zzz.'], start: ['Zzz…', 'Have you tried… turning it off… zzz.'], sway: ['Hm? Is the server down?', 'Five more minutes, Aai…'], bump: ['Zz— what? —zz.'], hit: ['I AM AWAKE! What broke?'], low: 'I am too awake to sleep and too tired to shout.', horn: ['WHO? WHAT? Is it Monday?'], calm: ['Zzz…', 'Snrrk… deploy it… zzz.'],
      3: 'Best sleep in weeks. Are we there?', 2: 'I dreamt of potholes.', 1: 'Well, I am up now.', 0: 'I would sleep better on the road divider.',
    },
  },
  team: {
    who: 'Under-12 cricket final', wants: 'Fast, before the toss!', color: '#ff922b', faces: [['Gully Gang XI', ['shirt', 5, 0], ['kid', 0, 1.1], ['kid', 2, 2], ['kid', 0, -1]], ['Peth Panthers', ['shirt', 2, 0], ['kid', 2, 1.1], ['kid', 3, 2], ['kid', 1, -1]]],
    time: 1.8, sway: 9, upset: 2.6, hit: 12, fast: 0, thrill: 4, horn: -2,
    say: {
      hail: ['The final starts in ten minutes and we have the only bat!', 'Room for a team? Some of us are small.'], start: ['Chala! Openers, pad up in the car!'], near: ['Howzat!', 'Off the edge!'], slide: ['What a swing!', 'Reverse swing!'], sway: ['Coach! He is standing on my face!'], hit: ['Clean bowled!', 'No ball!'], slow: ['This is a Test match.'], low: 'They are giving them a walkover!', horn: ['Horn! Horn! Horn!'],
      3: 'We won the toss! You are man of the match!', 2: 'Second innings, but we made it.', 1: 'We only lost by a car journey.', 0: 'You are out! Clean out!',
    },
  },
  shopper: {
    who: 'Eleven bags and a sale', wants: 'Gentle: there is glass in one of the bags', color: '#e599f7', faces: [['Mrs. Pathak', ['sari', 1, 0]], ['The Shinde sisters', ['sari', 1, 0], ['sari', 3, 1.1]], ['Three aunties', ['sari', 0, 0], ['sari', 2, 1.1], ['sari', 4, -1.1]]],
    time: 4, sway: 5.4, upset: 3.4, hit: 26, fast: 85, thrill: 0, horn: 4,
    say: {
      hail: ['Fifty percent off! I bought twice as much.', 'Do not tell my husband how many bags you saw.'], start: ['Careful, one of these is a dinner set.', 'Which bag has the glasses? Drive as if all of them.'], sway: ['The bags are sliding!', 'That was the dinner set.'], bump: ['Clink. Did you hear a clink?'], hit: ['Now it is a jigsaw set!'], fast: ['The sale is over, there is no hurry!'], low: 'I kept the receipts, and I will add you to them.', horn: ['I have a headache from the sale already.'], calm: ['And did you hear about the Patils?', 'Forty rupees. For THIS. Imagine.'],
      3: 'Nothing broken! Here, a free tea towel.', 2: 'Five glasses is enough for anybody.', 1: 'It was a set of six.', 0: 'I am counting the broken plates. All of them.',
    },
  },
  dancer: {
    who: 'On stage in ten minutes', wants: 'Quickly, but no jerks: the make-up is wet', color: '#ffd43b', faces: [['Gauri', ['dancer', 2, 0]], ['Gauri and Isha', ['dancer', 2, 0], ['salwar', 0, 1.1]]],
    time: 2.1, sway: 7.6, upset: 3.4, hit: 18, fast: 0, thrill: 2, horn: 0,
    say: {
      hail: ['The tabla has started. I can feel it.', 'My hair took four hours. Drive carefully but NOW.'], start: ['One, two, three… drive!'], near: ['What footwork!'], slide: ['That was a perfect pirouette.'], sway: ['My eyeliner is on my ear!', 'Hold the turn, do not throw it!'], hit: ['My ankle bells!'], slow: ['They are on the slow part. So are we.'], low: 'They have sent on the magician instead.',
      3: 'Straight to the stage! That one is for you!', 2: 'I will skip the first verse.', 1: 'I will bow with the others.', 0: 'I could have danced there by now!',
    },
  },
  doctor: {
    who: 'Called to the hospital', wants: 'As fast as you can, without a scratch', color: '#ff6b6b', faces: [['Dr. Apte', ['shirt', 3, 0]], ['Dr. Sane', ['salwar', 3, 0]]],
    time: 1.65, sway: 99, upset: 0, hit: 26, fast: 0, thrill: 1, horn: 0,
    say: {
      hail: ['They need me in theatre. The hospital kind!', 'Emergency! Mine is not the car, please.'], start: ['Drive! And please do not add to my list.'], near: ['I have seen how that one ends.'], slide: ['My pulse is 140. That is a lot.'], hit: ['I am a doctor, not a passenger airbag!', 'Is anybody hurt? I am free in an hour.'], slow: ['The patient will recover before we arrive.'], low: 'They are reading the manual without me.', horn: ['Yes, clear the way!'],
      3: 'Just in time. You may have saved a life today!', 2: 'They kept him talking. Well done.', 1: 'He got better by himself.', 0: 'The ambulance would have been gentler!',
    },
  },
  couple: {
    who: 'First date', wants: 'Slow and smooth. No rush at all', color: '#ff8787', faces: [['Anand and Mugdha', ['shirt', 4, 0], ['salwar', 1, 1]], ['Nikhil and Rutuja', ['shirt', 0, 0], ['salwar', 2, 1]]],
    time: 6.5, sway: 5, upset: 3.4, hit: 28, fast: 64, thrill: 0, horn: 5,
    say: {
      hail: ['Anywhere with a view. (Take the long way!)', 'He said he has a car. Is this the car?'], start: ['So… do you also like… roads?'], sway: ['Oh! Sorry. Sorry! You first.', 'That is my chai on your shirt.'], bump: ['I was about to say something romantic.'], hit: ['Is it always this exciting with you?'], fast: ['We are not in a hurry, dada!'], low: 'She is texting her sister. I can see it.', horn: ['Dada! She was just about to laugh!'], calm: ['You like misal too? No way!', 'Look, the lights are pretty.'],
      3: 'She said yes to a second date!', 2: 'She said "maybe". That is good, no?', 1: 'She said she has a cousin like you.', 0: 'She has stopped talking to both of us.',
    },
  },
  family: {
    who: 'Off on a picnic', wants: 'No rush: a smooth, comfortable drive', color: '#ff8fab', faces: [['The Joshi family', ['shirt', 2, 0], ['sari', 1, 1.1], ['kid', 0, 2], ['kid', 1, -0.9]], ['The Gaikwads', ['kurta', 0, 0], ['salwar', 2, 1.1], ['kid', 2, 2], ['kid', 3, -0.9]]],
    time: 3.4, sway: 5.6, upset: 3, hit: 24, fast: 96, thrill: 0, horn: 4,
    say: {
      hail: ['All four of us, and the tiffin. Picnic!', 'Holiday! We have packed for a month. It is one day.'], start: ['Bye bye, Pune! Are we there yet?'], sway: ['Baba, I feel sick!', 'The tiffin is open!', 'Hold on to Chintu!'], bump: ['Again! Again!', 'My tea!'],
      hit: ['Is everybody all right?', 'Not in front of the children!'], fast: ['Aho, tell him to slow down.'], low: 'We should have taken the train.', horn: ['Chintu, do not copy him.'], calm: ['Look, sugarcane!', 'I spy with my little eye…', 'Anyone for bhel?'],
      3: 'Best picnic ever! Take some bhel.', 2: 'Lovely. Chintu, say thank you.', 1: 'Next time, the train.', 0: 'Chintu has been sick. In the tiffin.',
    },
  },
  groom: {
    who: 'Late for his own wedding', wants: 'Fast! But mind the turban', color: '#ffc83d', faces: [['Sagar', ['groom', 0, 0], ['kurta', 1, 1.1]], ['Ajinkya', ['groom', 0, 0], ['shirt', 0, 1.1]]],
    time: 1.8, sway: 8.4, upset: 3, hit: 17, fast: 0, thrill: 4, horn: 0,
    say: {
      hail: ['My wedding started ten minutes ago!', 'The horse has run away. Can you do forty horses?'], start: 'Go! She will marry the caterer!', near: ['Ha! Like a film!', 'My horse was slower!'], slide: ['The turban! Mind the turban!'], sway: ['My pheta is slipping!'],
      hit: ['Not the sherwani!', 'I need to arrive in one piece!'], slow: ['The priest is on his third chai.'], low: 'Her mother is calling. Again.', horn: ['Yes! Tell everybody!'],
      3: 'Just in time! You must stay for the food.', 2: 'They are still singing. Phew!', 1: 'We missed the first half…', 0: 'I should have waited for the horse!',
    },
  },
  band: {
    who: 'Booked for a wedding', wants: 'Fast, and honk along with the tune', color: '#fa5252', faces: [['Prabhakar Brass Band', ['band', 0, 0], ['band', 1, 1.2], ['band', 2, -1.2]], ['Two trumpets and a drum', ['band', 0, 0], ['band', 2, 1.2]]],
    time: 2, sway: 11, upset: 2, hit: 13, fast: 0, thrill: 3, horn: -5,
    say: {
      hail: ['The groom is on the horse and there is no music!', 'Mind the tuba. It is older than you.'], start: ['And a-one, and a-two, and a-GO!'], near: ['Cymbal crash! Nearly.'], slide: ['Trombone slide!'], sway: ['The tuba is on my foot.'], hit: ['Wrong note! WRONG NOTE!'], slow: ['Is this a funeral?'], low: 'They have hired a man with a phone.', horn: ['Paa-pa-paaa!', 'In tune! Again!', 'You are hired!'],
      3: 'Perfect timing! This tune is for you!', 2: 'We will start from the chorus.', 1: 'They danced to a ringtone.', 0: 'We could have marched there by now!',
    },
  },
  warkari: {
    who: 'On the way to the temple', wants: 'No rush: peaceful and smooth, they are singing', color: '#ffe066', faces: [['Three warkaris', ['warkari', 0, 0], ['warkari', 2, 1.2], ['warkari', 3, -1.2]], ['Tukaram Bua and Janabai', ['warkari', 3, 0], ['warkari', 2, 1.2]]],
    time: 5, sway: 5.2, upset: 3, hit: 28, fast: 88, thrill: 0, horn: 4,
    say: {
      hail: ['Ram Krishna Hari! We usually walk. Today, knees.', 'Room for three, and a veena?'], start: ['Gyanba Tukaram! Gyanba Tukaram!'], sway: ['We have lost the second verse.', 'The tulsi! Hold the tulsi!'], bump: ['Hari, Hari!'], hit: ['Vitthala! That was close.'], fast: ['The temple has stood 700 years. It will wait.'], low: 'Walking was quicker for the soul.', horn: ['He is singing in another key.'], calm: ['Vitthal, Vitthal…', 'You have a very peaceful taxi.'],
      3: 'May every light be green for you!', 2: 'Hari bless you. And your brakes.', 1: 'We will pray for your driving.', 0: 'Seven hundred years on foot, and now we know why.',
    },
  },
  newlyweds: {
    who: 'Off on honeymoon', wants: 'No rush: keep it smooth for the photographs', color: '#faa2c1', faces: [['Mr. and Mrs. Jadhav', ['groom', 0, 0], ['sari', 0, 1.1]]],
    time: 4, sway: 6, upset: 3, hit: 24, fast: 100, thrill: 0, horn: 2,
    say: {
      hail: ['Just married! Please tie the tin cans on.', 'Our own car is still covered in flowers.'], start: ['Selfie! Say "shrikhand"!'], sway: ['Blurred again!', 'You are sitting on my garland.'], bump: ['That photo is only teeth.'], hit: ['Our first accident together!'], fast: ['We have a whole life, dada. Slowly!'], low: 'Our first argument is about taxis.', horn: ['Yes, yes, everybody knows now.'], calm: ['Look at the hills!', 'One more photo. For my mother.'],
      3: 'Perfect! You are in all our photos.', 2: 'Lovely. A few were in focus.', 1: 'We will say it was the monsoon.', 0: 'My mother warned me about trips.',
    },
  },
  trekkers: {
    who: 'Hungry trekkers', wants: 'Fast! The misal at home is running out', color: '#69db7c', faces: [['Riya and Kabir', ['trek', 0, 0], ['trek', 1, 1.1]], ['Kabir, slightly lost', ['trek', 1, 0]], ['Four tired trekkers', ['trek', 0, 0], ['trek', 1, 1.1], ['shirt', 4, 2.1], ['trek', 0, -1.1]]],
    time: 1.9, sway: 99, upset: 0, hit: 10, fast: 0, thrill: 5, horn: 0,
    say: {
      hail: ['Five hours up, and no bus down!', 'The map said "easy". The map lied.'], start: 'To the nearest misal. Fast!', near: ['Whoa! Scarier than the fort!', 'Again!'], slide: ['This beats trekking!'], hit: ['My knees have had worse.'], slow: ['We came down faster on foot.'],
      low: 'I am eating the map.', horn: ['Echo point!'], 3: 'Legend! Misal is on us.', 2: 'Made it. I cannot feel my legs.', 1: 'The kitchen is closed…', 0: 'The fort was easier than this.',
    },
  },
  farmer: {
    who: 'Vegetables for the market', wants: 'No rush: there are eggs in the basket', color: '#94d82d', faces: [['Namdev Kaka', ['farmer', 0, 0]], ['Namdev Kaka and Mavshi', ['farmer', 0, 0], ['sari', 4, 1.1]]],
    time: 4.6, sway: 5, upset: 3.6, hit: 30, fast: 80, thrill: 0, horn: 3,
    say: {
      hail: ['Ram Ram! Any room for me and my basket?', 'City prices today! If I get there.'], start: 'Easy now. There are eggs under the methi.', sway: ['The eggs, the eggs!', 'My bullocks corner better.'], bump: ['That was one egg.', 'Two eggs.'], hit: ['Omelette!'], fast: ['Is it raining, that you run?'],
      low: 'There is more egg on me than in here.', horn: ['Even my buffalo is quieter.'], calm: ['Good rain this year.', 'You drive like a farmer. Good.'], 3: 'Not one broken! Take some brinjals.', 2: 'Most of them made it.', 1: 'Do you sell omelettes?', 0: 'I should have waited for a tractor.',
    },
  },
  dholi: {
    who: 'Dhol player, next show in town', wants: 'Fast and loud: use the horn!', color: '#ff922b', faces: [['Sunny', ['dhol', 0, 0]], ['Sunny and Bunty', ['dhol', 0, 0], ['tasha', 0, 1.4]]],
    time: 1.9, sway: 99, upset: 0, hit: 9, fast: 0, thrill: 4, horn: -5,
    say: {
      hail: ['My pathak is starting without me!', 'One show down, four to go!'], start: 'Play the horn, I will play the dhol!', near: ['Dhin tak!', 'What timing!'], slide: ['Dha dha dhin!'], hit: ['Off the beat!'], slow: ['This is a lullaby.'], low: 'They have given my dhol to my cousin.', horn: ['Dhin!', 'Yes! With the beat!', 'Again! Dhin tak tak!'],
      3: 'Ek number! Come and dance!', 2: 'I can hear them. Thanks!', 1: 'They are packing up…', 0: 'You have lost the beat. Completely.',
    },
  },
  fair: {
    who: 'Four rides and too much candy floss', wants: 'Very gently, or he will be sick', color: '#f783ac', faces: [['Bandu and his uncle', ['kid', 2, 0], ['shirt', 2, 1]], ['Pinky and her cousin', ['kid', 3, 0], ['salwar', 1, 1]]],
    time: 5, sway: 4.4, upset: 4.4, hit: 28, fast: 72, thrill: 0, horn: 2,
    say: {
      hail: ['Six jalebis, then the giant wheel. Do you have a bag?', 'Do not say the word "food".'], start: ['Window open. Eyes on the horizon.'], sway: ['Oh no. Oh no no no.', 'It is coming up like the giant wheel!'], bump: ['Hurk—', 'Do not do that again.'], hit: ['That was better than the bumper cars. Hurk.'], fast: ['Too fast! He has gone green!'], low: 'He is the colour of a parrot!', horn: ['Shh. Loud things make it worse.'], calm: ['He is pink again.', 'Breathe. Think of plain rice.'],
      3: 'Not a drop! Can we stop for ice cream?', 2: 'That was close. Very close.', 1: 'You may want to clean behind the seat.', 0: 'Stop! STOP! …too late.',
    },
  },
  guests: {
    who: 'Home from a wedding, very full', wants: 'Slow bends: eleven gulab jamuns', color: '#da77f2', faces: [['The Kale aunties', ['sari', 2, 0], ['sari', 0, 1.1], ['sari', 3, -1.1]], ['Mama and Mami', ['kurta', 3, 0], ['sari', 1, 1.1]]],
    time: 4.6, sway: 4.8, upset: 3.6, hit: 28, fast: 84, thrill: 0, horn: 4,
    say: {
      hail: ['The food! The food! I cannot do up my seat belt.', 'She wore RED. To a wedding. I have photographs.'], start: ['Gently. There is shrikhand in here.'], sway: ['The basundi is moving!', 'I had the third helping for this?'], bump: ['Oof! That was a jamun.'], hit: ['And I thought the uncle\'s dancing was bad!'], fast: ['The wedding is over, beta. Slow down.'], low: 'I would rather listen to the DJ again.', horn: ['Is that the band again?'], calm: ['The paneer was dry, no?', 'Very nice boy. Is he married?'],
      3: 'Lovely ride! We will find you a wife.', 2: 'All right. The band was worse.', 1: 'I will tell everybody at the next wedding.', 0: 'We need to lie down. For a week.',
    },
  },
};
for (const p of Object.values(PEOPLE)) p.name = p.faces[0][0];

/*
 * Cargo numbers
 *   rim   how far the liquid may swing before it goes over the side (0 = not a liquid)
 *   sway  m/s² of cornering and braking it does not mind
 *   shake damage per second for a rough road
 *   hit   damage in a full-speed crash
 *   cool  condition won back per second while the ride is calm
 *   wind  km/h above which it blows away
 *   horn  damage from every toot
 *   melt  lost per second, whatever the driver does
 *   from  who hands it over: [who, figure, variation], one or more
 */
const solid = { rim: 0, spill: 0, cool: 0 };
export const CARGO = {
  misal: { name: 'Hot misal', meter: 'Misal left', from: [['Kaku\'s misal stall', 'cook', 0], ['Wedding kitchen', 'cook', 1]], wants: 'No hard corners: it sloshes', color: '#ff6a3a', rim: 0.27, spill: 100, sway: 99, upset: 0, shake: 1.6, hit: 26, cool: 0,
    say: { hail: ['Forty plates of misal. Full to the top!', 'Office lunch. They are already angry.'], start: 'Take the corners gently!', sway: ['The rassa is going over!', 'Splash!', 'My shirt! My misal!'], bump: ['Slosh, slosh…'], hit: ['There goes the farsan!'], low: 'Is there any misal left?',
      3: 'Every drop! Have a plate, extra spicy.', 2: 'A bit spilt. Add more pav.', 1: 'That is dry bhaji now.', 0: 'So we are delivering an empty pot.' } },
  idol: { name: 'Ganpati idol', meter: 'Idol safe', from: [['Tambe the sculptor', 'artist', 0], ['Mandal committee', 'kurta', 2]], wants: 'No bumps: mind cobbles and kerbs', color: '#ffc83d', ...solid, sway: 4.9, upset: 3.6, shake: 9, hit: 46,
    say: { hail: ['Three months of work. Please, no bumps.', 'The whole lane is waiting for him.'], start: 'Bappa is on board. Savkash!', sway: ['Hold him steady!', 'The garland is slipping!'], bump: ['Not over the bumps!', 'Go round it!'], hit: ['Careful with Bappa!'], low: 'I can hardly look.',
      3: 'Perfect! Ganpati Bappa Morya!', 2: 'A small touch-up and he is ready.', 1: 'I will be painting all night.', 0: 'He needs to go back to the workshop.' } },
  crackers: { name: 'Diwali firecrackers', meter: 'Calm', from: [['Fataka shop', 'shop', 0]], wants: 'Jolts light the fuse. Calm driving cools it', color: '#ff4b2b', ...solid, sway: 3.7, upset: 11, shake: 7, hit: 62, cool: 5, boom: true,
    say: { hail: ['Ten thousand rockets. What could go wrong?', 'Do you smoke? No? Good. Load it up.'], start: 'Do not shake them. Really.', sway: ['What is that hissing?', 'Easy! EASY!'], bump: ['Something is ticking!'], hit: ['Why is it glowing?!'], low: 'It is going to blow! Slow down!', calm: ['Good, it is cooling down.'],
      3: 'Not one spark! Happy Diwali!', 2: 'A little smoky, but fine.', 1: 'Why are they warm?', 0: 'I told you. Savkash.' } },
  cake: { name: 'Five-storey wedding cake', meter: 'Cake standing', from: [['Camp bakery', 'cook', 0], ['Nervous baker', 'cook', 1]], wants: 'It is tall and it leans: slow, wide corners', color: '#ffc9de', ...solid, sway: 3.9, upset: 6, shake: 5, hit: 58,
    say: { hail: ['Two days of icing. Do not even breathe on it.', 'The bride wanted five floors. There is no lift.'], start: 'Imagine it is a sleeping baby. A very tall one.', sway: ['It is leaning! IT IS LEANING!', 'The top floor is moving out!'], bump: ['A rose has fallen off.'], hit: ['That was the balcony!', 'It is a bungalow now.'], low: 'Bring spoons. Everybody.',
      3: 'Still five floors! The bride is crying. Happily!', 2: 'Turn the dented side to the wall.', 1: 'We will call it a "rustic" cake.', 0: 'It is now a pudding.' } },
  bangles: { name: 'Glass bangles', meter: 'Bangles whole', from: [['Bangle seller', 'sari', 0], ['Tulshibaug trader', 'kurta', 0]], wants: 'Ten thousand of them: no bumps, no knocks', color: '#38d9a9', ...solid, sway: 5.4, upset: 3.2, shake: 11, hit: 50,
    say: { hail: ['Ten thousand bangles, all glass. All of them.', 'For the festival market. Please, no music.'], start: 'If it sounds like rain, stop.', sway: ['Chun-chun-chun!', 'The green ones are sliding!'], bump: ['Tinkle.', 'That was a dozen, size 2.6.'], hit: ['CHHAN!', 'Mind the glass. There is a lot of it.'], low: 'It is mostly glitter now.', calm: ['So quiet. Perfect.'],
      3: 'Not one crack! Take a pair for your mother.', 2: 'We will sell the odd ones single.', 1: 'Modern art, perhaps.', 0: 'You have invented sand.' } },
  speakers: { name: 'DJ wall of sound', meter: 'Bass left', from: [['DJ Santosh', 'shop', 1], ['Mandal sound man', 'shirt', 4]], wants: 'Top-heavy: it topples if you brake hard', color: '#845ef7', ...solid, sway: 4.4, upset: 5, shake: 3.5, hit: 40,
    say: { hail: ['Twenty thousand watts. The neighbours love us.', 'Baraat tonight! No speakers, no dancing.'], start: 'Tight ropes, slow turns. Check, check.', sway: ['The bass is walking!', 'Drop the beat, not the box!'], bump: ['Dhup.', 'Free sample.'], hit: ['That was the subwoofer.', 'Feedback!'], low: 'One speaker left. It only plays bhajans.',
      3: 'Full power! Can you hear me in Mumbai?', 2: 'A slight buzz. Nobody will notice at this volume.', 1: 'It is an acoustic evening now.', 0: 'We will clap.' } },
  milk: { name: 'Morning milk', meter: 'Milk left', from: [['Katraj dairyman', 'farmer', 0], ['Gokhale Dairy', 'kurta', 3]], wants: 'Open cans: brake softly, corner softly', color: '#e7f5ff', rim: 0.31, spill: 90, sway: 99, upset: 0, shake: 1.4, hit: 24, cool: 0,
    say: { hail: ['Six hundred litres. The whole peth wants its chai.', 'Fresh from the buffalo. She says hello.'], start: 'Slowly, or it will be butter.', sway: ['Slosh! There goes somebody\'s chai.', 'The cats are following us!'], bump: ['We are making lassi.'], hit: ['No use crying. But I am crying.'], low: 'We can offer them black tea.',
      3: 'To the brim! The peth will have its chai.', 2: 'Half-full. I am an optimist.', 1: 'It is mostly cream now.', 0: 'The road has very strong bones now.' } },
  flowers: { name: 'Marigold mountain', meter: 'Flowers left', from: [['Flower market', 'sari', 4], ['Garland maker', 'kurta', 0]], wants: 'They fly off above 55 km/h', color: '#ff922b', ...solid, sway: 6.4, upset: 3, shake: 2, hit: 22, wind: 55,
    say: { hail: ['Two hundred kilos of zendu, loose on top.', 'Dasara tomorrow. Everybody wants garlands!'], start: 'Under fifty-five, or we decorate the road.', fast: ['They are flying! Slow down!', 'It is raining marigolds!'], sway: ['The heap is sliding!'], bump: ['Poof! Petals.'], hit: ['A lovely mess.'], low: 'I can see the floor of the truck.', calm: ['Smells good, no?'],
      3: 'A whole mountain! Put one on your mirror.', 2: 'A smaller mountain. Fine.', 1: 'Enough for one small garland.', 0: 'Very pretty road. Empty truck.' } },
  house: { name: 'The Patils\' whole house', meter: 'House in one piece', from: [['Mr. Patil, moving house', 'shirt', 2], ['Mrs. Patil, moving house', 'sari', 3]], wants: 'Badly tied: gently round the corners', color: '#a9e34b', ...solid, sway: 5, upset: 4, shake: 5, hit: 38,
    say: { hail: ['One cupboard, one fridge, forty years of newspapers.', 'I tied it myself. Why are you laughing?'], start: 'The mirror was a wedding present. Just saying.', sway: ['The cupboard door is open!', 'There goes a chappal!'], bump: ['That was the good china.', 'The fan is on. How is the fan on?'], hit: ['The TV! Not the TV!'], low: 'We will need a smaller flat.',
      3: 'Everything here! Even the thing I wanted to lose.', 2: 'One chair has three legs. It is a stool now.', 1: 'Well, less to unpack.', 0: 'We will be needing a hotel.' } },
  pots: { name: 'Clay water pots', meter: 'Pots whole', from: [['Kumbhar, the potter', 'artist', 0]], wants: 'Long way, thin clay: no bumps', color: '#e8895a', ...solid, sway: 5, upset: 3, shake: 9, hit: 40,
    say: { hail: ['Sixty matkas, straight from the kiln.', 'Summer is coming. Everybody wants cold water.'], start: 'Listen for the clinking.', sway: ['Clink!', 'They are leaning!'], bump: ['Clink, clink…', 'That one had a name.'], hit: ['CRASH! Oh no.', 'There goes a dozen.'], low: 'Now it is a load of tiles.', calm: ['Not a sound. Lovely.'],
      3: 'Every single one! Shabbas!', 2: 'A few chips. Nobody will see.', 1: 'We can sell them as flower pots.', 0: 'I asked for pots, not gravel.' } },
  hens: { name: 'Sixty hens', meter: 'Hens calm', from: [['Hadapsar poultry', 'farmer', 0], ['Egg man', 'shirt', 1]], wants: 'Nervous: no horn, no jolts', color: '#ffa94d', ...solid, sway: 4.6, upset: 4.4, shake: 4, hit: 32, cool: 2, horn: 9,
    say: { hail: ['Sixty ladies. All of them have opinions.', 'They lay when they are happy. Keep them happy.'], start: 'Do NOT use the horn.', sway: ['Pa-KAAK!', 'Kok kok KOK!'], bump: ['Kok?', 'Somebody laid one. In shock.'], hit: ['PAKAAAK! Feathers everywhere!'], horn: ['PA-KAAAAK! I SAID NO HORN!', 'Now they are all shouting.'], low: 'They are digging a tunnel.', calm: ['Kok… kok… zzz.', 'One has laid an egg!'],
      3: 'Forty new eggs! They loved it.', 2: 'A bit ruffled.', 1: 'They want to speak to a lawyer.', 0: 'Sixty hens are now citizens of Pune.' } },
  books: { name: 'Books from ABC', meter: 'Books in order', from: [['Appa Balwant Chowk bookshop', 'shop', 1], ['Second-hand bookseller', 'kurta', 2]], wants: 'Tall stacks: gentle corners', color: '#74c0fc', ...solid, sway: 5.0, upset: 4, shake: 4, hit: 34,
    say: { hail: ['Nine hundred books. Alphabetical. For now.', 'Every exam guide in Maharashtra, second hand.'], start: 'Please, not one page out of order.', sway: ['There goes the letter K!', 'Volume two is leaving!'], bump: ['Flap.', 'Somebody lost the page.'], hit: ['The dictionaries! They have come undone!'], low: 'It is one very long book now.', calm: ['Shh. This is practically a library.'],
      3: 'Still alphabetical! Take a novel.', 2: 'Close enough. Who reads the index?', 1: 'We will sell them by weight.', 0: 'Pune is reading. On the road.' } },
  cycles: { name: 'Thirty cycles', meter: 'Cycles straight', from: [['Cycle shop', 'shop', 2], ['Old cycle mistri', 'shirt', 1]], wants: 'Tied by hope: no knocks', color: '#38d9a9', ...solid, sway: 5.8, upset: 3.6, shake: 6, hit: 50,
    say: { hail: ['Once all of Pune was on these. Bring back the good days!', 'A full school order. Bells tested. All of them.'], start: 'Listen for the bells. Bells mean trouble.', sway: ['Tring tring!', 'One is trying to ride away!'], bump: ['Tring!'], hit: ['That was a wheel. Now it is an egg.'], low: 'We are delivering unicycles.', calm: ['Not one bell. Beautiful.'],
      3: 'Thirty cycles, thirty round wheels!', 2: 'A little bend adds character.', 1: 'They only turn left now.', 0: 'Scrap dealer is next door, at least.' } },
  ice: { name: 'Blocks of ice', meter: 'Ice left', from: [['Ice factory', 'shirt', 3], ['Barf-wala', 'cook', 1]], wants: 'It is melting: do not dawdle', color: '#a5d8ff', ...solid, sway: 6.0, upset: 3.4, shake: 3, hit: 30, melt: 0.12,
    say: { hail: ['One tonne of ice, and it is thirty-eight degrees.', 'Every minute this gets easier to lift. That is bad.'], start: 'Quickly! It is already dripping!', sway: ['It is sliding! Everything is sliding!', 'Kulfi overboard!'], bump: ['Crack.'], hit: ['Crushed ice! We wanted blocks!'], low: 'We are delivering water.', calm: ['Drip… drip…'],
      3: 'Still blocks! Take a gola.', 2: 'Good size for a sugarcane stall.', 1: 'It fits in one glass.', 0: 'Very clean truck, dada.' } },
  sugarcane: { name: 'Sugarcane for the rasvanti', meter: 'Cane left', from: [['Rasvanti owner', 'kurta', 0], ['Cane farmer', 'farmer', 1]], wants: 'Long and loose: easy on the bends', color: '#a9e34b', ...solid, sway: 5.2, upset: 4.2, shake: 3, hit: 28,
    say: { hail: ['Sweet as a promise! With ginger and lime, sweeter.', 'The bull has retired. The machine is thirsty.'], start: 'It sticks out at the back. Remember that.', sway: ['There go two glasses!', 'The cane is swinging!'], bump: ['Crunch.'], hit: ['Fresh juice! On the road!'], low: 'I will sell the leaves.', calm: ['Chew one. Go on.'],
      3: 'All here! One glass, no ice.', 2: 'The cows thank you for the rest.', 1: 'One small glass, for sharing.', 0: 'Elephants would be so happy with you.' } },
  goats: { name: 'Four goats', meter: 'Goats calm', from: [['Chakan market', 'farmer', 0]], wants: 'They hate corners and crashes', color: '#c0a58a', ...solid, sway: 4.2, upset: 5, shake: 3, hit: 30, cool: 2.4,
    say: { hail: ['Sold in the city! They have never seen a truck.', 'The brown one bites. The others only plan to.'], start: 'Do not brake hard. They take it personally.', sway: ['Maaa!', 'MAAAA!', 'Raju is eating the rope!'], bump: ['Maa-a-a-a!'], hit: ['Maaa! (That was rude.)'], low: 'They are planning something.', calm: ['They are asleep. Shh.'],
      3: 'Look, they like you!', 2: 'A bit dizzy, that is all.', 1: 'This one will need a holiday.', 0: 'They have jumped! All of them!' } },
  haldi: { name: 'Haldi from Jejuri', meter: 'Haldi left', from: [['Bhandara trader', 'kurta', 0]], wants: 'Open sacks: every jolt is a cloud', color: '#ffd43b', ...solid, sway: 5.2, upset: 4, shake: 7, hit: 32,
    say: { hail: ['Finest turmeric. The sacks do not close.', 'White shirt? Brave man.'], start: 'Yelkot yelkot! Go gently.', sway: ['Achoo!', 'The road is turning yellow!'], bump: ['Poof!', 'I can taste it.'], hit: ['Poof! Sorry, everybody!'], low: 'Everything is yellow except the sacks.',
      3: 'Pure gold! Jai Malhar!', 2: 'You look a bit yellow yourself.', 1: 'We could sweep it up…', 0: 'You have seasoned the whole highway.' } },
  fruit: { name: 'Saswad sitaphal', meter: 'Fruit whole', from: [['Orchard at Saswad', 'farmer', 0]], wants: 'Ripe and soft: easy on the brakes', color: '#8ce99a', ...solid, sway: 4.6, upset: 4, shake: 6, hit: 36,
    say: { hail: ['Ripe today, jam tomorrow. Chala!', 'Do not squeeze them. Do not even look at them hard.'], start: 'Softly. They bruise if you shout.', sway: ['One overboard!', 'They are rolling!'], bump: ['Squash.', 'That was a good one.'], hit: ['Milkshake!'], low: 'Do you have a spoon?',
      3: 'Perfect! Take a box home.', 2: 'A few for the juice stall.', 1: 'It is all milkshake.', 0: 'This is just a wet crate.' } },
  dahi: { name: 'Matka dahi from the fort', meter: 'Dahi set', from: [['Sinhagad dahi seller', 'sari', 1]], wants: 'It must stay set: steady and level', color: '#fff3bf', rim: 0.36, spill: 70, sway: 99, upset: 0, shake: 4, hit: 30, cool: 0,
    say: { hail: ['Two hundred little matkas. Set since dawn.', 'From the top of the fort. I carried them down. You just drive.'], start: 'Keep it level and it stays curd.', sway: ['It is wobbling like a politician!', 'That one is taak now.'], bump: ['Blup.'], hit: ['Splat! On the windscreen!'], low: 'We are selling it as lassi.',
      3: 'Firm as the fort! Take two.', 2: 'A little loose. Add sugar.', 1: 'Buttermilk it is.', 0: 'You have washed the truck in dahi.' } },
  chikki: { name: 'Lonavala chikki', meter: 'Chikki whole', from: [['Chikki shop', 'shop', 0], ['Fudge and chikki shop', 'kurta', 2]], wants: 'Brittle, in glass jars: no knocks', color: '#e8a33d', ...solid, sway: 5.6, upset: 3.4, shake: 8, hit: 52,
    say: { hail: ['Nobody comes home from Lonavala without chikki.', 'Eighty jars. Peanut, sesame, and one mystery.'], start: 'Brittle means brittle, dada.', sway: ['The jars are kissing!'], bump: ['Crick.', 'Crack.'], hit: ['Crunch! Now it is topping.'], low: 'Sell it as sprinkles.', calm: ['Have a broken one. There is one. Sorry, two.'],
      3: 'Every slab whole! Crunchy work.', 2: 'Broken bits taste the same.', 1: 'Chikki powder. Very modern.', 0: 'My dentist will be pleased, at least.' } },
  balloons: { name: 'Balloons from the jatra', meter: 'Balloons left', from: [['Balloon seller', 'kurta', 1]], wants: 'They break loose above 65 km/h', color: '#4dabf7', ...solid, sway: 7, upset: 3, shake: 3, hit: 34, wind: 65,
    say: { hail: ['A hundred and twenty! If the truck floats, brake.', 'Birthday in the city. The child is five and very serious.'], start: 'Slowly, or we all go to Mumbai. By air.', fast: ['There goes a red one!', 'Bye bye, balloon! SLOW DOWN!'], sway: ['They are pulling to the left!'], bump: ['Pop!'], hit: ['Pop! Pop! POP!'], low: 'Now it is just string.', calm: ['Such a pretty truck.'],
      3: 'All here! The child has smiled. Once.', 2: 'A few flew home by themselves.', 1: 'Enough for a small, sad party.', 0: 'Look up. That is your delivery.' } },
  onions: { name: 'Chakan onions', meter: 'Onions left', from: [['Onion trader', 'farmer', 0], ['Chakan market', 'kurta', 3]], wants: 'Heaped high: they roll off in the bends', color: '#d6336c', ...solid, sway: 5.4, upset: 5, shake: 4, hit: 26,
    say: { hail: ['Prices doubled this morning. Drive like it is gold.', 'Three tonnes. You will cry when you see my bill.'], start: 'What falls off, you pay for.', sway: ['Rolling! They are rolling!', 'Somebody behind us is making bhaji.'], bump: ['Three gone.', 'Bounce, bounce…'], hit: ['Half a salad, there.'], low: 'I am crying, and it is not the onions.',
      3: 'All of them! These are happy tears.', 2: 'A few for the birds.', 1: 'The highway smells wonderful.', 0: 'Not one left. And I cannot stop crying.' } },
  kadhi: { name: 'Pot of kadhi', meter: 'Kadhi left', from: [['Sushila Aaji', 'aaji', 1]], wants: 'Do not spill it', color: '#ffe08a', rim: 0.44, spill: 55, sway: 99, upset: 0, shake: 1, hit: 24, cool: 0,
    say: { sway: ['Hold the lid!', 'Kadhi on the seat!'], bump: ['Mind my kadhi!'], hit: ['My kadhi!'], low: 'Now it is only a spoonful.', 0: 'My poor kadhi.' } },
};
