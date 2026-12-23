'use strict';
// The gradients a coral can burst in (see features/blooms.js). Each is a list
// of stops, blended in straight lines, as gradient_creator.py saves them.
//   coral .. glow     made for this piece
//   saved 1 .. 8      the ones in ../gradients/, copied here so the page opens without a server
//   print 1 .. 7      taken from the coloured poem strips in a set of woodblock-printed pages: the
//                     printed colour down each strip, top to bottom (`from` says which)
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
 },
 {
  "name": "print 1",
  "from": "picture 6, left page",
  "stops": [
   {
    "position": 0.0,
    "color": [
     94,
     82,
     122
    ]
   },
   {
    "position": 0.077,
    "color": [
     110,
     93,
     117
    ]
   },
   {
    "position": 0.154,
    "color": [
     103,
     85,
     121
    ]
   },
   {
    "position": 0.231,
    "color": [
     142,
     125,
     146
    ]
   },
   {
    "position": 0.308,
    "color": [
     219,
     192,
     170
    ]
   },
   {
    "position": 0.385,
    "color": [
     238,
     207,
     175
    ]
   },
   {
    "position": 0.462,
    "color": [
     239,
     207,
     175
    ]
   },
   {
    "position": 0.538,
    "color": [
     238,
     205,
     172
    ]
   },
   {
    "position": 0.615,
    "color": [
     237,
     201,
     169
    ]
   },
   {
    "position": 0.692,
    "color": [
     231,
     178,
     154
    ]
   },
   {
    "position": 0.769,
    "color": [
     205,
     108,
     106
    ]
   },
   {
    "position": 0.846,
    "color": [
     188,
     90,
     90
    ]
   },
   {
    "position": 0.923,
    "color": [
     180,
     88,
     86
    ]
   },
   {
    "position": 1.0,
    "color": [
     173,
     68,
     72
    ]
   }
  ]
 },
 {
  "name": "print 2",
  "from": "picture 14, left page",
  "stops": [
   {
    "position": 0.0,
    "color": [
     176,
     72,
     70
    ]
   },
   {
    "position": 0.077,
    "color": [
     152,
     72,
     67
    ]
   },
   {
    "position": 0.154,
    "color": [
     176,
     82,
     77
    ]
   },
   {
    "position": 0.231,
    "color": [
     197,
     111,
     99
    ]
   },
   {
    "position": 0.308,
    "color": [
     222,
     177,
     146
    ]
   },
   {
    "position": 0.385,
    "color": [
     230,
     199,
     162
    ]
   },
   {
    "position": 0.462,
    "color": [
     231,
     202,
     164
    ]
   },
   {
    "position": 0.538,
    "color": [
     230,
     200,
     163
    ]
   },
   {
    "position": 0.615,
    "color": [
     232,
     201,
     164
    ]
   },
   {
    "position": 0.692,
    "color": [
     230,
     198,
     162
    ]
   },
   {
    "position": 0.769,
    "color": [
     209,
     182,
     153
    ]
   },
   {
    "position": 0.846,
    "color": [
     161,
     146,
     136
    ]
   },
   {
    "position": 0.923,
    "color": [
     133,
     126,
     131
    ]
   },
   {
    "position": 1.0,
    "color": [
     105,
     108,
     128
    ]
   }
  ]
 },
 {
  "name": "print 3",
  "from": "picture 1, left page",
  "stops": [
   {
    "position": 0.0,
    "color": [
     168,
     79,
     72
    ]
   },
   {
    "position": 0.077,
    "color": [
     178,
     92,
     82
    ]
   },
   {
    "position": 0.154,
    "color": [
     189,
     105,
     92
    ]
   },
   {
    "position": 0.231,
    "color": [
     202,
     128,
     108
    ]
   },
   {
    "position": 0.308,
    "color": [
     222,
     177,
     142
    ]
   },
   {
    "position": 0.385,
    "color": [
     229,
     199,
     157
    ]
   },
   {
    "position": 0.462,
    "color": [
     231,
     203,
     159
    ]
   },
   {
    "position": 0.538,
    "color": [
     232,
     205,
     160
    ]
   },
   {
    "position": 0.615,
    "color": [
     230,
     203,
     158
    ]
   },
   {
    "position": 0.692,
    "color": [
     230,
     203,
     156
    ]
   },
   {
    "position": 0.769,
    "color": [
     228,
     201,
     152
    ]
   },
   {
    "position": 0.846,
    "color": [
     225,
     198,
     144
    ]
   },
   {
    "position": 0.923,
    "color": [
     221,
     195,
     131
    ]
   },
   {
    "position": 1.0,
    "color": [
     219,
     193,
     119
    ]
   }
  ]
 },
 {
  "name": "print 4",
  "from": "picture 8, left page",
  "stops": [
   {
    "position": 0.0,
    "color": [
     186,
     88,
     82
    ]
   },
   {
    "position": 0.077,
    "color": [
     186,
     96,
     88
    ]
   },
   {
    "position": 0.154,
    "color": [
     181,
     97,
     86
    ]
   },
   {
    "position": 0.231,
    "color": [
     181,
     92,
     82
    ]
   },
   {
    "position": 0.308,
    "color": [
     184,
     106,
     91
    ]
   },
   {
    "position": 0.385,
    "color": [
     226,
     180,
     151
    ]
   },
   {
    "position": 0.462,
    "color": [
     236,
     199,
     166
    ]
   },
   {
    "position": 0.538,
    "color": [
     230,
     194,
     160
    ]
   },
   {
    "position": 0.615,
    "color": [
     222,
     191,
     154
    ]
   },
   {
    "position": 0.692,
    "color": [
     205,
     182,
     142
    ]
   },
   {
    "position": 0.769,
    "color": [
     197,
     179,
     137
    ]
   },
   {
    "position": 0.846,
    "color": [
     190,
     176,
     133
    ]
   },
   {
    "position": 0.923,
    "color": [
     186,
     174,
     129
    ]
   },
   {
    "position": 1.0,
    "color": [
     182,
     171,
     125
    ]
   }
  ]
 },
 {
  "name": "print 5",
  "from": "picture 7, right page",
  "stops": [
   {
    "position": 0.0,
    "color": [
     104,
     99,
     126
    ]
   },
   {
    "position": 0.077,
    "color": [
     129,
     121,
     123
    ]
   },
   {
    "position": 0.154,
    "color": [
     120,
     114,
     124
    ]
   },
   {
    "position": 0.231,
    "color": [
     115,
     112,
     129
    ]
   },
   {
    "position": 0.308,
    "color": [
     134,
     130,
     132
    ]
   },
   {
    "position": 0.385,
    "color": [
     169,
     161,
     140
    ]
   },
   {
    "position": 0.462,
    "color": [
     192,
     179,
     140
    ]
   },
   {
    "position": 0.538,
    "color": [
     196,
     182,
     140
    ]
   },
   {
    "position": 0.615,
    "color": [
     194,
     181,
     138
    ]
   },
   {
    "position": 0.692,
    "color": [
     193,
     180,
     136
    ]
   },
   {
    "position": 0.769,
    "color": [
     192,
     178,
     130
    ]
   },
   {
    "position": 0.846,
    "color": [
     186,
     173,
     113
    ]
   },
   {
    "position": 0.923,
    "color": [
     184,
     173,
     103
    ]
   },
   {
    "position": 1.0,
    "color": [
     181,
     170,
     96
    ]
   }
  ]
 },
 {
  "name": "print 6",
  "from": "picture 15, left page",
  "stops": [
   {
    "position": 0.0,
    "color": [
     135,
     161,
     119
    ]
   },
   {
    "position": 0.077,
    "color": [
     135,
     157,
     116
    ]
   },
   {
    "position": 0.154,
    "color": [
     137,
     157,
     115
    ]
   },
   {
    "position": 0.231,
    "color": [
     157,
     170,
     124
    ]
   },
   {
    "position": 0.308,
    "color": [
     196,
     189,
     142
    ]
   },
   {
    "position": 0.385,
    "color": [
     221,
     202,
     156
    ]
   },
   {
    "position": 0.462,
    "color": [
     229,
     206,
     160
    ]
   },
   {
    "position": 0.538,
    "color": [
     230,
     205,
     160
    ]
   },
   {
    "position": 0.615,
    "color": [
     225,
     202,
     159
    ]
   },
   {
    "position": 0.692,
    "color": [
     199,
     180,
     147
    ]
   },
   {
    "position": 0.769,
    "color": [
     155,
     143,
     137
    ]
   },
   {
    "position": 0.846,
    "color": [
     130,
     122,
     131
    ]
   },
   {
    "position": 0.923,
    "color": [
     124,
     118,
     128
    ]
   },
   {
    "position": 1.0,
    "color": [
     126,
     116,
     114
    ]
   }
  ]
 },
 {
  "name": "print 7",
  "from": "picture 6, right page",
  "stops": [
   {
    "position": 0.0,
    "color": [
     160,
     54,
     54
    ]
   },
   {
    "position": 0.077,
    "color": [
     150,
     60,
     57
    ]
   },
   {
    "position": 0.154,
    "color": [
     153,
     63,
     58
    ]
   },
   {
    "position": 0.231,
    "color": [
     154,
     67,
     64
    ]
   },
   {
    "position": 0.308,
    "color": [
     175,
     100,
     92
    ]
   },
   {
    "position": 0.385,
    "color": [
     201,
     156,
     130
    ]
   },
   {
    "position": 0.462,
    "color": [
     208,
     174,
     139
    ]
   },
   {
    "position": 0.538,
    "color": [
     206,
     174,
     139
    ]
   },
   {
    "position": 0.615,
    "color": [
     193,
     165,
     135
    ]
   },
   {
    "position": 0.692,
    "color": [
     151,
     134,
     123
    ]
   },
   {
    "position": 0.769,
    "color": [
     138,
     123,
     119
    ]
   },
   {
    "position": 0.846,
    "color": [
     134,
     119,
     117
    ]
   },
   {
    "position": 0.923,
    "color": [
     132,
     117,
     117
    ]
   },
   {
    "position": 1.0,
    "color": [
     135,
     118,
     110
    ]
   }
  ]
 }
];
