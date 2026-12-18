// A line from him for each kind of stop, plus a photographer's tip. These are suggestions about the PLACE (what to look for),
// never claims about what happened, so they are safe to show before she has been there. Matched on the stop's name.
const N = [
  [/malec/i, "Walk it slow, baby. Palms, sea, and a whole row of sculptures. Everything here wants to be photographed.", "Shoot the seahorse low, so it stands against the sky."],
  [/guadalupe|church/i, "Look up, jaan. That crown on the tower is the skyline of this whole town.", "Step back down the street and let the tower sit between the rooftops."],
  [/plaza de armas/i, "Sit a minute, baby. This is where the town lets its evening happen.", "People are the best subject here. Keep it candid."],
  [/cuale/i, "A little island of green in the middle of the city, jaan. Slow walk, cold drink.", "Look for river light coming through the trees."],
  [/zona rom/i, "Colour on every corner, baby. Take the long way.", "Murals look best in the morning, before the sun flattens them."],
  [/chocolate/i, "Get your hands messy, Weenie. I want proof.", "Shoot the melting, not the finished bar."],
  [/artwalk|art walk/i, "A whole old town turned into a gallery for one night. You'll love it.", "If the crowd moves, hold still and let it blur around you."],
  [/whale|catamaran/i, "Eyes on the horizon, baby, and keep your hands steady. Big things are out there.", "Burst mode, and watch for the splash before the tail."],
  [/marina/i, "Boats, mountains, quiet water. An easy start, jaan.", "Golden light on the masts, about an hour before sunset."],
  [/sunset|christmas eve/i, "This is the one I'd most love to stand next to you for, baby.", "Expose for the sky and let people be silhouettes."],
  [/camarones/i, "Toes in, phone away for a minute. Then take one, jaan.", "Low and wide, with the waterline leading into the frame."],
  [/breakfast/i, "Chilaquiles first, baby. Then the day can begin.", "Window light on the plate. Nothing else needed."],
  [/beach club|resort|swim|ocean|relax/i, "Do nothing beautifully today, my love.", "Let someone else be the subject for once: a hat, a book, a shadow."],
  [/spa/i, "You deserve every minute of this, baby.", null],
  [/lunch|dinner|taco/i, "Eat slowly, jaan. And send me a picture of the plate.", "Shoot it from just above, before the first bite."],
  [/airport|flight|journey home|transfer/i, "Safe travels, baby. Text me the second you land.", null],
  [/hotel|check/i, "Shoes off, windows open, and tell me everything.", null],
  [/pack/i, "Pack light, bring home heavy memories.", null],
  [/early night/i, "Sleep well, Weenie. Tomorrow is going to be good.", null],
  [/home/i, "Welcome home, my love.", null]
];
export const loveNote = (title) => { const m = N.find(([re]) => re.test(title || "")); return m ? { line: m[1], tip: m[2] } : null; };
