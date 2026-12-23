'use strict';
// The gradients a coral can burst in (see features/blooms.js). Each is a list
// of stops, blended in straight lines, as gradient_creator.py saves them.
//   coral .. glow     made for this piece
//   saved 1 .. 8      the ones in ../gradients/, copied here so the page opens without a server
// To add one, add it here and name it in a scheme's `blooms` in palette.js.
const GRADIENTS = [
 {
  "name": "coral",
  "stops": [
   {
    "position": 0,
    "color": [
     92,
     18,
     48
    ]
   },
   {
    "position": 0.25,
    "color": [
     214,
     58,
     94
    ]
   },
   {
    "position": 0.5,
    "color": [
     255,
     138,
     107
    ]
   },
   {
    "position": 0.72,
    "color": [
     255,
     217,
     184
    ]
   },
   {
    "position": 1,
    "color": [
     255,
     246,
     234
    ]
   }
  ]
 },
 {
  "name": "anemone",
  "stops": [
   {
    "position": 0,
    "color": [
     42,
     15,
     74
    ]
   },
   {
    "position": 0.3,
    "color": [
     138,
     47,
     176
    ]
   },
   {
    "position": 0.55,
    "color": [
     232,
     95,
     192
    ]
   },
   {
    "position": 0.8,
    "color": [
     255,
     183,
     224
    ]
   },
   {
    "position": 1,
    "color": [
     255,
     240,
     250
    ]
   }
  ]
 },
 {
  "name": "sea fan",
  "stops": [
   {
    "position": 0,
    "color": [
     107,
     42,
     0
    ]
   },
   {
    "position": 0.3,
    "color": [
     217,
     101,
     26
    ]
   },
   {
    "position": 0.6,
    "color": [
     255,
     178,
     62
    ]
   },
   {
    "position": 0.85,
    "color": [
     255,
     232,
     154
    ]
   },
   {
    "position": 1,
    "color": [
     255,
     251,
     224
    ]
   }
  ]
 },
 {
  "name": "ember",
  "stops": [
   {
    "position": 0,
    "color": [
     27,
     10,
     58
    ]
   },
   {
    "position": 0.35,
    "color": [
     123,
     44,
     191
    ]
   },
   {
    "position": 0.6,
    "color": [
     255,
     77,
     141
    ]
   },
   {
    "position": 0.85,
    "color": [
     255,
     179,
     107
    ]
   },
   {
    "position": 1,
    "color": [
     255,
     242,
     214
    ]
   }
  ]
 },
 {
  "name": "lagoon",
  "stops": [
   {
    "position": 0,
    "color": [
     0,
     59,
     70
    ]
   },
   {
    "position": 0.35,
    "color": [
     7,
     136,
     155
    ]
   },
   {
    "position": 0.65,
    "color": [
     102,
     209,
     197
    ]
   },
   {
    "position": 0.9,
    "color": [
     224,
     251,
     244
    ]
   },
   {
    "position": 1,
    "color": [
     255,
     255,
     255
    ]
   }
  ]
 },
 {
  "name": "glow",
  "stops": [
   {
    "position": 0,
    "color": [
     0,
     26,
     46
    ]
   },
   {
    "position": 0.3,
    "color": [
     0,
     95,
     115
    ]
   },
   {
    "position": 0.55,
    "color": [
     15,
     224,
     192
    ]
   },
   {
    "position": 0.75,
    "color": [
     157,
     255,
     224
    ]
   },
   {
    "position": 1,
    "color": [
     240,
     255,
     249
    ]
   }
  ]
 },
 {
  "name": "saved 1",
  "file": "gradient_20251010_145425",
  "stops": [
   {
    "position": 0.0,
    "color": [
     97,
     75,
     61
    ]
   },
   {
    "position": 0.2069,
    "color": [
     224,
     163,
     163
    ]
   },
   {
    "position": 0.5034,
    "color": [
     139,
     127,
     113
    ]
   },
   {
    "position": 0.7707,
    "color": [
     168,
     43,
     43
    ]
   },
   {
    "position": 1.0,
    "color": [
     61,
     46,
     39
    ]
   }
  ]
 },
 {
  "name": "saved 2",
  "file": "gradient_20251010_145618",
  "stops": [
   {
    "position": 0.0,
    "color": [
     97,
     75,
     61
    ]
   },
   {
    "position": 0.2069,
    "color": [
     224,
     163,
     163
    ]
   },
   {
    "position": 0.5034,
    "color": [
     139,
     127,
     113
    ]
   },
   {
    "position": 0.7707,
    "color": [
     180,
     152,
     141
    ]
   },
   {
    "position": 1.0,
    "color": [
     61,
     46,
     39
    ]
   }
  ]
 },
 {
  "name": "saved 3",
  "file": "gradient_20251010_150733",
  "stops": [
   {
    "position": 0.0,
    "color": [
     97,
     75,
     61
    ]
   },
   {
    "position": 0.2069,
    "color": [
     224,
     163,
     163
    ]
   },
   {
    "position": 0.3621,
    "color": [
     110,
     157,
     211
    ]
   },
   {
    "position": 0.5034,
    "color": [
     139,
     127,
     113
    ]
   },
   {
    "position": 0.7707,
    "color": [
     168,
     43,
     43
    ]
   },
   {
    "position": 1.0,
    "color": [
     61,
     46,
     39
    ]
   }
  ]
 },
 {
  "name": "saved 4",
  "file": "gradient_20251010_221155",
  "stops": [
   {
    "position": 0.0,
    "color": [
     107,
     154,
     206
    ]
   },
   {
    "position": 0.1828,
    "color": [
     221,
     218,
     161
    ]
   },
   {
    "position": 0.3517,
    "color": [
     223,
     233,
     232
    ]
   },
   {
    "position": 0.4862,
    "color": [
     128,
     128,
     128
    ]
   },
   {
    "position": 0.6293,
    "color": [
     190,
     199,
     204
    ]
   },
   {
    "position": 0.7776,
    "color": [
     147,
     189,
     234
    ]
   },
   {
    "position": 1.0,
    "color": [
     109,
     157,
     206
    ]
   }
  ]
 },
 {
  "name": "saved 5",
  "file": "gradient_20251011_112016",
  "stops": [
   {
    "position": 0.0,
    "color": [
     97,
     75,
     61
    ]
   },
   {
    "position": 0.0586,
    "color": [
     128,
     128,
     128
    ]
   },
   {
    "position": 0.1414,
    "color": [
     229,
     223,
     181
    ]
   },
   {
    "position": 0.2069,
    "color": [
     224,
     163,
     163
    ]
   },
   {
    "position": 0.2345,
    "color": [
     173,
     148,
     148
    ]
   },
   {
    "position": 0.2776,
    "color": [
     225,
     149,
     149
    ]
   },
   {
    "position": 0.3621,
    "color": [
     110,
     157,
     211
    ]
   },
   {
    "position": 0.5034,
    "color": [
     139,
     127,
     113
    ]
   },
   {
    "position": 0.7707,
    "color": [
     168,
     43,
     43
    ]
   },
   {
    "position": 1.0,
    "color": [
     61,
     46,
     39
    ]
   }
  ]
 },
 {
  "name": "saved 6",
  "file": "gradient_20251011_132136",
  "stops": [
   {
    "position": 0.0,
    "color": [
     0,
     2,
     1
    ]
   },
   {
    "position": 0.1362,
    "color": [
     128,
     128,
     128
    ]
   },
   {
    "position": 0.3086,
    "color": [
     128,
     128,
     128
    ]
   },
   {
    "position": 0.3966,
    "color": [
     128,
     128,
     128
    ]
   },
   {
    "position": 0.5138,
    "color": [
     223,
     221,
     220
    ]
   },
   {
    "position": 0.6155,
    "color": [
     128,
     128,
     128
    ]
   },
   {
    "position": 0.6983,
    "color": [
     152,
     151,
     147
    ]
   },
   {
    "position": 0.781,
    "color": [
     207,
     206,
     202
    ]
   },
   {
    "position": 0.8828,
    "color": [
     127,
     125,
     123
    ]
   },
   {
    "position": 1.0,
    "color": [
     215,
     213,
     212
    ]
   }
  ]
 },
 {
  "name": "saved 7",
  "file": "gradient_20251012_163737",
  "stops": [
   {
    "position": 0.0,
    "color": [
     174,
     166,
     177
    ]
   },
   {
    "position": 0.1362,
    "color": [
     188,
     157,
     168
    ]
   },
   {
    "position": 0.4328,
    "color": [
     201,
     199,
     213
    ]
   },
   {
    "position": 0.7741,
    "color": [
     199,
     171,
     179
    ]
   },
   {
    "position": 1.0,
    "color": [
     0,
     0,
     255
    ]
   }
  ]
 },
 {
  "name": "saved 8",
  "file": "gradient_20251012_164707",
  "stops": [
   {
    "position": 0.0,
    "color": [
     174,
     162,
     146
    ]
   },
   {
    "position": 0.1569,
    "color": [
     221,
     231,
     227
    ]
   },
   {
    "position": 0.2776,
    "color": [
     172,
     157,
     119
    ]
   },
   {
    "position": 0.4397,
    "color": [
     37,
     18,
     7
    ]
   },
   {
    "position": 0.6586,
    "color": [
     213,
     224,
     205
    ]
   },
   {
    "position": 0.8483,
    "color": [
     35,
     14,
     4
    ]
   },
   {
    "position": 1.0,
    "color": [
     87,
     67,
     43
    ]
   }
  ]
 }
];
