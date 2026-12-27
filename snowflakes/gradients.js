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
 },
 {
  "name": "reel 1",
  "stops": [
   {
    "position": 0,
    "color": [
     150,
     170,
     36
    ]
   },
   {
    "position": 0.126,
    "color": [
     186,
     208,
     44
    ]
   },
   {
    "position": 0.257,
    "color": [
     212,
     234,
     47
    ]
   },
   {
    "position": 0.538,
    "color": [
     232,
     255,
     37
    ]
   },
   {
    "position": 1,
    "color": [
     232,
     254,
     46
    ]
   }
  ]
 },
 {
  "name": "reel 2",
  "stops": [
   {
    "position": 0,
    "color": [
     218,
     58,
     15
    ]
   },
   {
    "position": 0.425,
    "color": [
     233,
     95,
     15
    ]
   },
   {
    "position": 0.673,
    "color": [
     225,
     97,
     152
    ]
   },
   {
    "position": 1,
    "color": [
     228,
     148,
     20
    ]
   }
  ]
 },
 {
  "name": "reel 3",
  "stops": [
   {
    "position": 0,
    "color": [
     128,
     35,
     28
    ]
   },
   {
    "position": 0.41,
    "color": [
     194,
     44,
     27
    ]
   },
   {
    "position": 0.723,
    "color": [
     220,
     69,
     45
    ]
   },
   {
    "position": 0.884,
    "color": [
     138,
     115,
     112
    ]
   },
   {
    "position": 1,
    "color": [
     228,
     128,
     101
    ]
   }
  ]
 },
 {
  "name": "reel 4",
  "stops": [
   {
    "position": 0,
    "color": [
     81,
     169,
     85
    ]
   },
   {
    "position": 0.523,
    "color": [
     74,
     153,
     248
    ]
   },
   {
    "position": 0.887,
    "color": [
     97,
     165,
     157
    ]
   },
   {
    "position": 1,
    "color": [
     189,
     230,
     229
    ]
   }
  ]
 },
 {
  "name": "reel 5",
  "stops": [
   {
    "position": 0,
    "color": [
     8,
     26,
     8
    ]
   },
   {
    "position": 0.398,
    "color": [
     25,
     118,
     21
    ]
   },
   {
    "position": 0.491,
    "color": [
     26,
     192,
     21
    ]
   },
   {
    "position": 0.536,
    "color": [
     35,
     230,
     30
    ]
   },
   {
    "position": 1,
    "color": [
     23,
     255,
     15
    ]
   }
  ]
 },
 {
  "name": "reel 6",
  "stops": [
   {
    "position": 0,
    "color": [
     40,
     33,
     34
    ]
   },
   {
    "position": 0.201,
    "color": [
     111,
     108,
     111
    ]
   },
   {
    "position": 1,
    "color": [
     234,
     88,
     52
    ]
   }
  ]
 },
 {
  "name": "reel 7",
  "stops": [
   {
    "position": 0,
    "color": [
     3,
     1,
     15
    ]
   },
   {
    "position": 0.309,
    "color": [
     69,
     27,
     193
    ]
   },
   {
    "position": 0.423,
    "color": [
     188,
     58,
     184
    ]
   },
   {
    "position": 0.529,
    "color": [
     237,
     127,
     72
    ]
   },
   {
    "position": 1,
    "color": [
     246,
     200,
     63
    ]
   }
  ]
 },
 {
  "name": "reel 8",
  "stops": [
   {
    "position": 0,
    "color": [
     6,
     2,
     2
    ]
   },
   {
    "position": 0.26,
    "color": [
     62,
     12,
     9
    ]
   },
   {
    "position": 0.382,
    "color": [
     108,
     17,
     15
    ]
   },
   {
    "position": 0.551,
    "color": [
     161,
     11,
     13
    ]
   },
   {
    "position": 1,
    "color": [
     213,
     3,
     12
    ]
   }
  ]
 },
 {
  "name": "reel 9",
  "stops": [
   {
    "position": 0,
    "color": [
     133,
     60,
     25
    ]
   },
   {
    "position": 0.33,
    "color": [
     58,
     106,
     70
    ]
   },
   {
    "position": 0.548,
    "color": [
     182,
     106,
     36
    ]
   },
   {
    "position": 0.789,
    "color": [
     187,
     174,
     60
    ]
   },
   {
    "position": 1,
    "color": [
     201,
     196,
     151
    ]
   }
  ]
 },
 {
  "name": "reel 10",
  "stops": [
   {
    "position": 0,
    "color": [
     46,
     51,
     27
    ]
   },
   {
    "position": 0.246,
    "color": [
     115,
     63,
     21
    ]
   },
   {
    "position": 0.393,
    "color": [
     77,
     131,
     34
    ]
   },
   {
    "position": 0.69,
    "color": [
     103,
     176,
     29
    ]
   },
   {
    "position": 1,
    "color": [
     202,
     140,
     23
    ]
   }
  ]
 },
 {
  "name": "reel 11",
  "stops": [
   {
    "position": 0,
    "color": [
     83,
     24,
     4
    ]
   },
   {
    "position": 0.224,
    "color": [
     135,
     51,
     11
    ]
   },
   {
    "position": 0.407,
    "color": [
     104,
     92,
     63
    ]
   },
   {
    "position": 0.637,
    "color": [
     184,
     74,
     13
    ]
   },
   {
    "position": 1,
    "color": [
     193,
     146,
     82
    ]
   }
  ]
 },
 {
  "name": "reel 12",
  "stops": [
   {
    "position": 0,
    "color": [
     80,
     158,
     85
    ]
   },
   {
    "position": 0.314,
    "color": [
     76,
     153,
     244
    ]
   },
   {
    "position": 0.638,
    "color": [
     87,
     183,
     86
    ]
   },
   {
    "position": 0.843,
    "color": [
     112,
     169,
     164
    ]
   },
   {
    "position": 1,
    "color": [
     196,
     236,
     234
    ]
   }
  ]
 },
 {
  "name": "reel 13",
  "stops": [
   {
    "position": 0,
    "color": [
     181,
     17,
     30
    ]
   },
   {
    "position": 0.274,
    "color": [
     90,
     95,
     88
    ]
   },
   {
    "position": 0.526,
    "color": [
     188,
     83,
     108
    ]
   },
   {
    "position": 0.736,
    "color": [
     88,
     176,
     179
    ]
   },
   {
    "position": 1,
    "color": [
     193,
     135,
     167
    ]
   }
  ]
 },
 {
  "name": "reel 14",
  "stops": [
   {
    "position": 0,
    "color": [
     57,
     46,
     44
    ]
   },
   {
    "position": 0.36,
    "color": [
     126,
     30,
     17
    ]
   },
   {
    "position": 0.592,
    "color": [
     179,
     53,
     13
    ]
   },
   {
    "position": 0.79,
    "color": [
     225,
     86,
     29
    ]
   },
   {
    "position": 1,
    "color": [
     182,
     165,
     164
    ]
   }
  ]
 },
 {
  "name": "reel 15",
  "stops": [
   {
    "position": 0,
    "color": [
     21,
     23,
     18
    ]
   },
   {
    "position": 0.488,
    "color": [
     35,
     71,
     177
    ]
   },
   {
    "position": 0.693,
    "color": [
     200,
     56,
     47
    ]
   },
   {
    "position": 0.798,
    "color": [
     115,
     199,
     67
    ]
   },
   {
    "position": 1,
    "color": [
     145,
     160,
     222
    ]
   }
  ]
 },
 {
  "name": "reel 16",
  "stops": [
   {
    "position": 0,
    "color": [
     82,
     59,
     50
    ]
   },
   {
    "position": 0.228,
    "color": [
     218,
     59,
     121
    ]
   },
   {
    "position": 0.429,
    "color": [
     142,
     119,
     108
    ]
   },
   {
    "position": 0.671,
    "color": [
     116,
     158,
     234
    ]
   },
   {
    "position": 1,
    "color": [
     212,
     152,
     162
    ]
   }
  ]
 },
 {
  "name": "reel 17",
  "stops": [
   {
    "position": 0,
    "color": [
     175,
     19,
     29
    ]
   },
   {
    "position": 0.287,
    "color": [
     210,
     110,
     50
    ]
   },
   {
    "position": 0.489,
    "color": [
     147,
     131,
     118
    ]
   },
   {
    "position": 0.666,
    "color": [
     238,
     195,
     58
    ]
   },
   {
    "position": 1,
    "color": [
     212,
     200,
     194
    ]
   }
  ]
 },
 {
  "name": "reel 18",
  "stops": [
   {
    "position": 0,
    "color": [
     41,
     43,
     50
    ]
   },
   {
    "position": 0.556,
    "color": [
     45,
     24,
     199
    ]
   },
   {
    "position": 0.667,
    "color": [
     188,
     16,
     43
    ]
   },
   {
    "position": 0.807,
    "color": [
     83,
     163,
     174
    ]
   },
   {
    "position": 1,
    "color": [
     205,
     153,
     93
    ]
   }
  ]
 },
 {
  "name": "reel 19",
  "stops": [
   {
    "position": 0,
    "color": [
     60,
     54,
     40
    ]
   },
   {
    "position": 0.356,
    "color": [
     176,
     24,
     29
    ]
   },
   {
    "position": 0.595,
    "color": [
     110,
     80,
     37
    ]
   },
   {
    "position": 0.838,
    "color": [
     182,
     139,
     43
    ]
   },
   {
    "position": 1,
    "color": [
     183,
     124,
     190
    ]
   }
  ]
 },
 {
  "name": "reel 20",
  "stops": [
   {
    "position": 0,
    "color": [
     25,
     24,
     108
    ]
   },
   {
    "position": 0.203,
    "color": [
     201,
     82,
     91
    ]
   },
   {
    "position": 0.342,
    "color": [
     50,
     169,
     209
    ]
   },
   {
    "position": 0.476,
    "color": [
     231,
     198,
     98
    ]
   },
   {
    "position": 1,
    "color": [
     209,
     212,
     203
    ]
   }
  ]
 },
 {
  "name": "reel 21",
  "stops": [
   {
    "position": 0,
    "color": [
     73,
     172,
     207
    ]
   },
   {
    "position": 0.53,
    "color": [
     125,
     171,
     201
    ]
   },
   {
    "position": 0.72,
    "color": [
     178,
     173,
     192
    ]
   },
   {
    "position": 1,
    "color": [
     213,
     175,
     189
    ]
   }
  ]
 },
 {
  "name": "reel 22",
  "stops": [
   {
    "position": 0,
    "color": [
     21,
     2,
     2
    ]
   },
   {
    "position": 0.478,
    "color": [
     142,
     36,
     21
    ]
   },
   {
    "position": 0.582,
    "color": [
     232,
     156,
     77
    ]
   },
   {
    "position": 0.768,
    "color": [
     244,
     183,
     100
    ]
   },
   {
    "position": 1,
    "color": [
     247,
     213,
     136
    ]
   }
  ]
 },
 {
  "name": "reel 23",
  "stops": [
   {
    "position": 0,
    "color": [
     44,
     27,
     24
    ]
   },
   {
    "position": 0.207,
    "color": [
     94,
     45,
     50
    ]
   },
   {
    "position": 0.432,
    "color": [
     160,
     18,
     44
    ]
   },
   {
    "position": 0.668,
    "color": [
     172,
     89,
     89
    ]
   },
   {
    "position": 1,
    "color": [
     168,
     143,
     144
    ]
   }
  ]
 },
 {
  "name": "reel 24",
  "stops": [
   {
    "position": 0,
    "color": [
     99,
     49,
     36
    ]
   },
   {
    "position": 0.209,
    "color": [
     126,
     71,
     53
    ]
   },
   {
    "position": 0.424,
    "color": [
     165,
     105,
     70
    ]
   },
   {
    "position": 0.684,
    "color": [
     197,
     151,
     113
    ]
   },
   {
    "position": 1,
    "color": [
     240,
     234,
     182
    ]
   }
  ]
 },
 {
  "name": "reel 25",
  "stops": [
   {
    "position": 0,
    "color": [
     50,
     25,
     35
    ]
   },
   {
    "position": 0.349,
    "color": [
     129,
     44,
     45
    ]
   },
   {
    "position": 0.619,
    "color": [
     69,
     58,
     140
    ]
   },
   {
    "position": 0.809,
    "color": [
     174,
     78,
     85
    ]
   },
   {
    "position": 1,
    "color": [
     213,
     144,
     158
    ]
   }
  ]
 },
 {
  "name": "reel 26",
  "stops": [
   {
    "position": 0,
    "color": [
     136,
     69,
     43
    ]
   },
   {
    "position": 0.286,
    "color": [
     143,
     84,
     55
    ]
   },
   {
    "position": 0.592,
    "color": [
     152,
     100,
     68
    ]
   },
   {
    "position": 0.787,
    "color": [
     159,
     130,
     116
    ]
   },
   {
    "position": 1,
    "color": [
     191,
     163,
     153
    ]
   }
  ]
 },
 {
  "name": "reel 27",
  "stops": [
   {
    "position": 0,
    "color": [
     7,
     10,
     14
    ]
   },
   {
    "position": 0.204,
    "color": [
     59,
     69,
     91
    ]
   },
   {
    "position": 0.497,
    "color": [
     50,
     70,
     177
    ]
   },
   {
    "position": 0.776,
    "color": [
     141,
     126,
     119
    ]
   },
   {
    "position": 1,
    "color": [
     160,
     177,
     195
    ]
   }
  ]
 },
 {
  "name": "reel 28",
  "stops": [
   {
    "position": 0,
    "color": [
     56,
     61,
     64
    ]
   },
   {
    "position": 0.425,
    "color": [
     53,
     97,
     220
    ]
   },
   {
    "position": 0.534,
    "color": [
     121,
     119,
     132
    ]
   },
   {
    "position": 0.71,
    "color": [
     40,
     170,
     227
    ]
   },
   {
    "position": 1,
    "color": [
     193,
     153,
     201
    ]
   }
  ]
 },
 {
  "name": "reel 29",
  "stops": [
   {
    "position": 0,
    "color": [
     202,
     141,
     163
    ]
   },
   {
    "position": 0.418,
    "color": [
     233,
     148,
     187
    ]
   },
   {
    "position": 0.761,
    "color": [
     234,
     190,
     157
    ]
   },
   {
    "position": 1,
    "color": [
     236,
     225,
     201
    ]
   }
  ]
 },
 {
  "name": "reel 30",
  "stops": [
   {
    "position": 0,
    "color": [
     70,
     65,
     47
    ]
   },
   {
    "position": 0.349,
    "color": [
     77,
     121,
     148
    ]
   },
   {
    "position": 0.629,
    "color": [
     96,
     133,
     67
    ]
   },
   {
    "position": 0.796,
    "color": [
     155,
     166,
     64
    ]
   },
   {
    "position": 1,
    "color": [
     183,
     188,
     161
    ]
   }
  ]
 },
 {
  "name": "reel 31",
  "stops": [
   {
    "position": 0,
    "color": [
     80,
     90,
     83
    ]
   },
   {
    "position": 0.313,
    "color": [
     95,
     130,
     54
    ]
   },
   {
    "position": 0.737,
    "color": [
     108,
     147,
     68
    ]
   },
   {
    "position": 1,
    "color": [
     134,
     155,
     125
    ]
   }
  ]
 },
 {
  "name": "reel 32",
  "stops": [
   {
    "position": 0,
    "color": [
     144,
     33,
     50
    ]
   },
   {
    "position": 0.362,
    "color": [
     167,
     55,
     62
    ]
   },
   {
    "position": 0.58,
    "color": [
     96,
     94,
     87
    ]
   },
   {
    "position": 0.711,
    "color": [
     177,
     103,
     96
    ]
   },
   {
    "position": 1,
    "color": [
     198,
     191,
     187
    ]
   }
  ]
 },
 {
  "name": "reel 33",
  "stops": [
   {
    "position": 0,
    "color": [
     147,
     74,
     78
    ]
   },
   {
    "position": 0.324,
    "color": [
     75,
     120,
     75
    ]
   },
   {
    "position": 0.401,
    "color": [
     143,
     108,
     75
    ]
   },
   {
    "position": 0.527,
    "color": [
     177,
     135,
     32
    ]
   },
   {
    "position": 1,
    "color": [
     173,
     161,
     156
    ]
   }
  ]
 },
 {
  "name": "reel 34",
  "stops": [
   {
    "position": 0,
    "color": [
     70,
     76,
     67
    ]
   },
   {
    "position": 0.406,
    "color": [
     120,
     128,
     107
    ]
   },
   {
    "position": 0.578,
    "color": [
     204,
     120,
     27
    ]
   },
   {
    "position": 0.818,
    "color": [
     161,
     174,
     140
    ]
   },
   {
    "position": 1,
    "color": [
     214,
     215,
     190
    ]
   }
  ]
 },
 {
  "name": "reel 35",
  "stops": [
   {
    "position": 0,
    "color": [
     35,
     50,
     84
    ]
   },
   {
    "position": 0.353,
    "color": [
     74,
     58,
     65
    ]
   },
   {
    "position": 0.494,
    "color": [
     113,
     60,
     46
    ]
   },
   {
    "position": 0.748,
    "color": [
     149,
     84,
     65
    ]
   },
   {
    "position": 1,
    "color": [
     174,
     128,
     111
    ]
   }
  ]
 },
 {
  "name": "reel 36",
  "stops": [
   {
    "position": 0,
    "color": [
     62,
     83,
     107
    ]
   },
   {
    "position": 0.275,
    "color": [
     37,
     125,
     158
    ]
   },
   {
    "position": 0.546,
    "color": [
     94,
     114,
     137
    ]
   },
   {
    "position": 0.753,
    "color": [
     138,
     156,
     156
    ]
   },
   {
    "position": 1,
    "color": [
     191,
     191,
     165
    ]
   }
  ]
 },
 {
  "name": "reel 37",
  "stops": [
   {
    "position": 0,
    "color": [
     77,
     82,
     68
    ]
   },
   {
    "position": 0.294,
    "color": [
     64,
     111,
     139
    ]
   },
   {
    "position": 0.422,
    "color": [
     194,
     95,
     64
    ]
   },
   {
    "position": 0.651,
    "color": [
     150,
     152,
     96
    ]
   },
   {
    "position": 1,
    "color": [
     213,
     217,
     205
    ]
   }
  ]
 },
 {
  "name": "reel 38",
  "stops": [
   {
    "position": 0,
    "color": [
     46,
     29,
     39
    ]
   },
   {
    "position": 0.235,
    "color": [
     109,
     65,
     90
    ]
   },
   {
    "position": 0.524,
    "color": [
     182,
     63,
     122
    ]
   },
   {
    "position": 0.797,
    "color": [
     143,
     106,
     131
    ]
   },
   {
    "position": 1,
    "color": [
     215,
     201,
     203
    ]
   }
  ]
 },
 {
  "name": "reel 39",
  "stops": [
   {
    "position": 0,
    "color": [
     40,
     39,
     38
    ]
   },
   {
    "position": 0.308,
    "color": [
     60,
     51,
     59
    ]
   },
   {
    "position": 0.422,
    "color": [
     92,
     68,
     91
    ]
   },
   {
    "position": 0.504,
    "color": [
     152,
     92,
     129
    ]
   },
   {
    "position": 1,
    "color": [
     232,
     120,
     131
    ]
   }
  ]
 },
 {
  "name": "reel 40",
  "stops": [
   {
    "position": 0,
    "color": [
     42,
     25,
     20
    ]
   },
   {
    "position": 0.359,
    "color": [
     129,
     2,
     10
    ]
   },
   {
    "position": 0.588,
    "color": [
     90,
     32,
     25
    ]
   },
   {
    "position": 0.788,
    "color": [
     97,
     65,
     60
    ]
   },
   {
    "position": 1,
    "color": [
     136,
     105,
     113
    ]
   }
  ]
 },
 {
  "name": "reel 41",
  "stops": [
   {
    "position": 0,
    "color": [
     48,
     42,
     33
    ]
   },
   {
    "position": 0.418,
    "color": [
     113,
     88,
     67
    ]
   },
   {
    "position": 0.715,
    "color": [
     173,
     157,
     132
    ]
   },
   {
    "position": 0.863,
    "color": [
     196,
     170,
     24
    ]
   },
   {
    "position": 1,
    "color": [
     224,
     211,
     100
    ]
   }
  ]
 },
 {
  "name": "reel 42",
  "stops": [
   {
    "position": 0,
    "color": [
     31,
     41,
     13
    ]
   },
   {
    "position": 0.269,
    "color": [
     78,
     99,
     41
    ]
   },
   {
    "position": 0.447,
    "color": [
     120,
     147,
     63
    ]
   },
   {
    "position": 0.661,
    "color": [
     173,
     129,
     131
    ]
   },
   {
    "position": 1,
    "color": [
     221,
     202,
     159
    ]
   }
  ]
 },
 {
  "name": "reel 43",
  "stops": [
   {
    "position": 0,
    "color": [
     45,
     38,
     31
    ]
   },
   {
    "position": 0.202,
    "color": [
     80,
     58,
     47
    ]
   },
   {
    "position": 0.42,
    "color": [
     126,
     63,
     42
    ]
   },
   {
    "position": 0.718,
    "color": [
     145,
     91,
     59
    ]
   },
   {
    "position": 1,
    "color": [
     177,
     163,
     147
    ]
   }
  ]
 },
 {
  "name": "reel 44",
  "stops": [
   {
    "position": 0,
    "color": [
     102,
     74,
     45
    ]
   },
   {
    "position": 0.17,
    "color": [
     89,
     118,
     105
    ]
   },
   {
    "position": 0.273,
    "color": [
     208,
     82,
     74
    ]
   },
   {
    "position": 0.469,
    "color": [
     234,
     138,
     162
    ]
   },
   {
    "position": 1,
    "color": [
     211,
     204,
     207
    ]
   }
  ]
 },
 {
  "name": "reel 45",
  "stops": [
   {
    "position": 0,
    "color": [
     56,
     39,
     34
    ]
   },
   {
    "position": 0.347,
    "color": [
     184,
     19,
     18
    ]
   },
   {
    "position": 0.524,
    "color": [
     93,
     64,
     51
    ]
   },
   {
    "position": 0.728,
    "color": [
     148,
     102,
     77
    ]
   },
   {
    "position": 1,
    "color": [
     194,
     144,
     108
    ]
   }
  ]
 },
 {
  "name": "reel 46",
  "stops": [
   {
    "position": 0,
    "color": [
     57,
     41,
     35
    ]
   },
   {
    "position": 0.547,
    "color": [
     98,
     82,
     71
    ]
   },
   {
    "position": 0.695,
    "color": [
     195,
     37,
     52
    ]
   },
   {
    "position": 0.825,
    "color": [
     172,
     89,
     61
    ]
   },
   {
    "position": 1,
    "color": [
     172,
     147,
     94
    ]
   }
  ]
 },
 {
  "name": "reel 47",
  "stops": [
   {
    "position": 0,
    "color": [
     10,
     12,
     6
    ]
   },
   {
    "position": 0.332,
    "color": [
     102,
     80,
     37
    ]
   },
   {
    "position": 0.574,
    "color": [
     79,
     87,
     90
    ]
   },
   {
    "position": 0.712,
    "color": [
     166,
     71,
     97
    ]
   },
   {
    "position": 1,
    "color": [
     143,
     155,
     135
    ]
   }
  ]
 },
 {
  "name": "reel 48",
  "stops": [
   {
    "position": 0,
    "color": [
     133,
     81,
     56
    ]
   },
   {
    "position": 0.422,
    "color": [
     174,
     134,
     99
    ]
   },
   {
    "position": 0.521,
    "color": [
     206,
     183,
     157
    ]
   },
   {
    "position": 0.628,
    "color": [
     237,
     222,
     203
    ]
   },
   {
    "position": 1,
    "color": [
     243,
     228,
     215
    ]
   }
  ]
 },
 {
  "name": "reel 49",
  "stops": [
   {
    "position": 0,
    "color": [
     62,
     68,
     54
    ]
   },
   {
    "position": 0.158,
    "color": [
     109,
     106,
     76
    ]
   },
   {
    "position": 0.268,
    "color": [
     130,
     161,
     138
    ]
   },
   {
    "position": 0.362,
    "color": [
     202,
     169,
     80
    ]
   },
   {
    "position": 1,
    "color": [
     218,
     209,
     179
    ]
   }
  ]
 },
 {
  "name": "reel 50",
  "stops": [
   {
    "position": 0,
    "color": [
     35,
     18,
     39
    ]
   },
   {
    "position": 0.174,
    "color": [
     114,
     29,
     58
    ]
   },
   {
    "position": 0.357,
    "color": [
     101,
     58,
     73
    ]
   },
   {
    "position": 0.555,
    "color": [
     115,
     114,
     93
    ]
   },
   {
    "position": 1,
    "color": [
     165,
     138,
     120
    ]
   }
  ]
 },
 {
  "name": "reel 51",
  "stops": [
   {
    "position": 0,
    "color": [
     161,
     88,
     55
    ]
   },
   {
    "position": 0.219,
    "color": [
     176,
     141,
     112
    ]
   },
   {
    "position": 0.287,
    "color": [
     205,
     179,
     150
    ]
   },
   {
    "position": 0.342,
    "color": [
     226,
     212,
     185
    ]
   },
   {
    "position": 1,
    "color": [
     238,
     225,
     201
    ]
   }
  ]
 },
 {
  "name": "reel 52",
  "stops": [
   {
    "position": 0,
    "color": [
     54,
     42,
     37
    ]
   },
   {
    "position": 0.406,
    "color": [
     90,
     70,
     62
    ]
   },
   {
    "position": 0.612,
    "color": [
     189,
     60,
     60
    ]
   },
   {
    "position": 0.772,
    "color": [
     119,
     112,
     98
    ]
   },
   {
    "position": 1,
    "color": [
     201,
     153,
     101
    ]
   }
  ]
 },
 {
  "name": "reel 53",
  "stops": [
   {
    "position": 0,
    "color": [
     42,
     15,
     56
    ]
   },
   {
    "position": 0.344,
    "color": [
     163,
     27,
     67
    ]
   },
   {
    "position": 0.471,
    "color": [
     136,
     75,
     147
    ]
   },
   {
    "position": 0.55,
    "color": [
     217,
     122,
     196
    ]
   },
   {
    "position": 1,
    "color": [
     205,
     200,
     201
    ]
   }
  ]
 },
 {
  "name": "reel 54",
  "stops": [
   {
    "position": 0,
    "color": [
     77,
     56,
     54
    ]
   },
   {
    "position": 0.577,
    "color": [
     101,
     143,
     84
    ]
   },
   {
    "position": 0.752,
    "color": [
     93,
     162,
     208
    ]
   },
   {
    "position": 0.872,
    "color": [
     191,
     191,
     193
    ]
   },
   {
    "position": 1,
    "color": [
     202,
     222,
     95
    ]
   }
  ]
 },
 {
  "name": "reel 55",
  "stops": [
   {
    "position": 0,
    "color": [
     60,
     40,
     54
    ]
   },
   {
    "position": 0.252,
    "color": [
     173,
     35,
     82
    ]
   },
   {
    "position": 0.418,
    "color": [
     95,
     94,
     102
    ]
   },
   {
    "position": 0.608,
    "color": [
     85,
     145,
     152
    ]
   },
   {
    "position": 1,
    "color": [
     212,
     206,
     202
    ]
   }
  ]
 },
 {
  "name": "reel 56",
  "stops": [
   {
    "position": 0,
    "color": [
     54,
     40,
     34
    ]
   },
   {
    "position": 0.46,
    "color": [
     89,
     60,
     48
    ]
   },
   {
    "position": 0.63,
    "color": [
     206,
     31,
     24
    ]
   },
   {
    "position": 0.77,
    "color": [
     135,
     92,
     70
    ]
   },
   {
    "position": 1,
    "color": [
     188,
     139,
     108
    ]
   }
  ]
 },
 {
  "name": "reel 57",
  "stops": [
   {
    "position": 0,
    "color": [
     45,
     19,
     24
    ]
   },
   {
    "position": 0.542,
    "color": [
     97,
     14,
     27
    ]
   },
   {
    "position": 0.795,
    "color": [
     146,
     46,
     58
    ]
   },
   {
    "position": 0.9,
    "color": [
     99,
     83,
     87
    ]
   },
   {
    "position": 1,
    "color": [
     178,
     154,
     158
    ]
   }
  ]
 },
 {
  "name": "reel 58",
  "stops": [
   {
    "position": 0,
    "color": [
     67,
     63,
     56
    ]
   },
   {
    "position": 0.308,
    "color": [
     130,
     109,
     88
    ]
   },
   {
    "position": 0.542,
    "color": [
     180,
     154,
     128
    ]
   },
   {
    "position": 0.77,
    "color": [
     208,
     156,
     92
    ]
   },
   {
    "position": 1,
    "color": [
     206,
     185,
     160
    ]
   }
  ]
 },
 {
  "name": "reel 59",
  "stops": [
   {
    "position": 0,
    "color": [
     46,
     36,
     24
    ]
   },
   {
    "position": 0.26,
    "color": [
     74,
     54,
     32
    ]
   },
   {
    "position": 0.473,
    "color": [
     92,
     69,
     40
    ]
   },
   {
    "position": 0.713,
    "color": [
     119,
     89,
     52
    ]
   },
   {
    "position": 1,
    "color": [
     147,
     115,
     77
    ]
   }
  ]
 },
 {
  "name": "reel 60",
  "stops": [
   {
    "position": 0,
    "color": [
     198,
     8,
     22
    ]
   },
   {
    "position": 0.239,
    "color": [
     98,
     95,
     96
    ]
   },
   {
    "position": 0.321,
    "color": [
     195,
     89,
     102
    ]
   },
   {
    "position": 0.535,
    "color": [
     143,
     141,
     142
    ]
   },
   {
    "position": 1,
    "color": [
     163,
     162,
     162
    ]
   }
  ]
 },
 {
  "name": "reel 61",
  "stops": [
   {
    "position": 0,
    "color": [
     98,
     47,
     32
    ]
   },
   {
    "position": 0.238,
    "color": [
     130,
     97,
     73
    ]
   },
   {
    "position": 0.419,
    "color": [
     158,
     139,
     114
    ]
   },
   {
    "position": 0.631,
    "color": [
     190,
     171,
     145
    ]
   },
   {
    "position": 1,
    "color": [
     239,
     224,
     203
    ]
   }
  ]
 },
 {
  "name": "reel 62",
  "stops": [
   {
    "position": 0,
    "color": [
     17,
     29,
     62
    ]
   },
   {
    "position": 0.284,
    "color": [
     55,
     49,
     35
    ]
   },
   {
    "position": 0.612,
    "color": [
     66,
     92,
     27
    ]
   },
   {
    "position": 0.91,
    "color": [
     95,
     116,
     73
    ]
   },
   {
    "position": 1,
    "color": [
     148,
     170,
     143
    ]
   }
  ]
 },
 {
  "name": "reel 63",
  "stops": [
   {
    "position": 0,
    "color": [
     77,
     51,
     38
    ]
   },
   {
    "position": 0.188,
    "color": [
     139,
     113,
     93
    ]
   },
   {
    "position": 0.283,
    "color": [
     104,
     155,
     172
    ]
   },
   {
    "position": 0.465,
    "color": [
     186,
     159,
     136
    ]
   },
   {
    "position": 1,
    "color": [
     203,
     181,
     155
    ]
   }
  ]
 },
 {
  "name": "reel 64",
  "stops": [
   {
    "position": 0,
    "color": [
     56,
     48,
     27
    ]
   },
   {
    "position": 0.274,
    "color": [
     71,
     62,
     47
    ]
   },
   {
    "position": 0.558,
    "color": [
     96,
     80,
     22
    ]
   },
   {
    "position": 0.82,
    "color": [
     111,
     99,
     59
    ]
   },
   {
    "position": 1,
    "color": [
     135,
     138,
     119
    ]
   }
  ]
 },
 {
  "name": "reel 65",
  "stops": [
   {
    "position": 0,
    "color": [
     29,
     22,
     17
    ]
   },
   {
    "position": 0.389,
    "color": [
     49,
     41,
     34
    ]
   },
   {
    "position": 0.58,
    "color": [
     93,
     77,
     53
    ]
   },
   {
    "position": 0.756,
    "color": [
     157,
     50,
     43
    ]
   },
   {
    "position": 1,
    "color": [
     159,
     121,
     69
    ]
   }
  ]
 },
 {
  "name": "reel 66",
  "stops": [
   {
    "position": 0,
    "color": [
     50,
     14,
     110
    ]
   },
   {
    "position": 0.233,
    "color": [
     66,
     74,
     37
    ]
   },
   {
    "position": 0.491,
    "color": [
     122,
     114,
     74
    ]
   },
   {
    "position": 1,
    "color": [
     171,
     160,
     152
    ]
   }
  ]
 },
 {
  "name": "reel 67",
  "stops": [
   {
    "position": 0,
    "color": [
     13,
     13,
     15
    ]
   },
   {
    "position": 0.496,
    "color": [
     52,
     57,
     63
    ]
   },
   {
    "position": 0.653,
    "color": [
     173,
     50,
     77
    ]
   },
   {
    "position": 0.754,
    "color": [
     92,
     102,
     107
    ]
   },
   {
    "position": 1,
    "color": [
     45,
     174,
     65
    ]
   }
  ]
 },
 {
  "name": "reel 68",
  "stops": [
   {
    "position": 0,
    "color": [
     13,
     13,
     14
    ]
   },
   {
    "position": 0.362,
    "color": [
     34,
     23,
     24
    ]
   },
   {
    "position": 0.543,
    "color": [
     65,
     33,
     73
    ]
   },
   {
    "position": 0.635,
    "color": [
     130,
     61,
     142
    ]
   },
   {
    "position": 1,
    "color": [
     216,
     116,
     178
    ]
   }
  ]
 },
 {
  "name": "reel 69",
  "stops": [
   {
    "position": 0,
    "color": [
     23,
     12,
     7
    ]
   },
   {
    "position": 0.332,
    "color": [
     42,
     23,
     13
    ]
   },
   {
    "position": 0.536,
    "color": [
     84,
     45,
     25
    ]
   },
   {
    "position": 0.727,
    "color": [
     139,
     83,
     49
    ]
   },
   {
    "position": 1,
    "color": [
     196,
     144,
     100
    ]
   }
  ]
 },
 {
  "name": "reel 70",
  "stops": [
   {
    "position": 0,
    "color": [
     46,
     49,
     73
    ]
   },
   {
    "position": 0.397,
    "color": [
     96,
     77,
     69
    ]
   },
   {
    "position": 0.567,
    "color": [
     132,
     112,
     112
    ]
   },
   {
    "position": 0.673,
    "color": [
     177,
     149,
     201
    ]
   },
   {
    "position": 1,
    "color": [
     243,
     199,
     249
    ]
   }
  ]
 },
 {
  "name": "reel 71",
  "stops": [
   {
    "position": 0,
    "color": [
     109,
     55,
     46
    ]
   },
   {
    "position": 0.306,
    "color": [
     141,
     89,
     78
    ]
   },
   {
    "position": 0.505,
    "color": [
     168,
     126,
     111
    ]
   },
   {
    "position": 0.629,
    "color": [
     191,
     168,
     154
    ]
   },
   {
    "position": 1,
    "color": [
     208,
     209,
     202
    ]
   }
  ]
 },
 {
  "name": "reel 72",
  "stops": [
   {
    "position": 0,
    "color": [
     19,
     25,
     39
    ]
   },
   {
    "position": 0.326,
    "color": [
     60,
     22,
     13
    ]
   },
   {
    "position": 0.6,
    "color": [
     84,
     31,
     17
    ]
   },
   {
    "position": 1,
    "color": [
     93,
     43,
     29
    ]
   }
  ]
 },
 {
  "name": "reel 73",
  "stops": [
   {
    "position": 0,
    "color": [
     46,
     54,
     58
    ]
   },
   {
    "position": 0.28,
    "color": [
     146,
     54,
     81
    ]
   },
   {
    "position": 0.516,
    "color": [
     85,
     139,
     144
    ]
   },
   {
    "position": 0.729,
    "color": [
     170,
     153,
     159
    ]
   },
   {
    "position": 1,
    "color": [
     210,
     208,
     204
    ]
   }
  ]
 },
 {
  "name": "reel 74",
  "stops": [
   {
    "position": 0,
    "color": [
     17,
     22,
     22
    ]
   },
   {
    "position": 0.413,
    "color": [
     80,
     28,
     17
    ]
   },
   {
    "position": 0.734,
    "color": [
     50,
     53,
     54
    ]
   },
   {
    "position": 0.857,
    "color": [
     114,
     81,
     77
    ]
   },
   {
    "position": 1,
    "color": [
     181,
     131,
     126
    ]
   }
  ]
 },
 {
  "name": "reel 75",
  "stops": [
   {
    "position": 0,
    "color": [
     118,
     85,
     63
    ]
   },
   {
    "position": 0.226,
    "color": [
     148,
     144,
     144
    ]
   },
   {
    "position": 0.398,
    "color": [
     205,
     204,
     152
    ]
   },
   {
    "position": 0.606,
    "color": [
     203,
     213,
     207
    ]
   },
   {
    "position": 1,
    "color": [
     225,
     233,
     233
    ]
   }
  ]
 },
 {
  "name": "reel 76",
  "stops": [
   {
    "position": 0,
    "color": [
     10,
     8,
     14
    ]
   },
   {
    "position": 0.37,
    "color": [
     31,
     25,
     43
    ]
   },
   {
    "position": 0.586,
    "color": [
     21,
     31,
     88
    ]
   },
   {
    "position": 0.817,
    "color": [
     91,
     23,
     35
    ]
   },
   {
    "position": 1,
    "color": [
     142,
     57,
     75
    ]
   }
  ]
 },
 {
  "name": "reel 77",
  "stops": [
   {
    "position": 0,
    "color": [
     32,
     35,
     40
    ]
   },
   {
    "position": 0.3,
    "color": [
     49,
     49,
     53
    ]
   },
   {
    "position": 0.448,
    "color": [
     70,
     71,
     132
    ]
   },
   {
    "position": 0.629,
    "color": [
     126,
     106,
     95
    ]
   },
   {
    "position": 1,
    "color": [
     173,
     152,
     111
    ]
   }
  ]
 },
 {
  "name": "reel 78",
  "stops": [
   {
    "position": 0,
    "color": [
     22,
     21,
     17
    ]
   },
   {
    "position": 0.198,
    "color": [
     59,
     50,
     33
    ]
   },
   {
    "position": 0.391,
    "color": [
     102,
     85,
     58
    ]
   },
   {
    "position": 0.638,
    "color": [
     147,
     125,
     88
    ]
   },
   {
    "position": 1,
    "color": [
     188,
     168,
     131
    ]
   }
  ]
 },
 {
  "name": "reel 79",
  "stops": [
   {
    "position": 0,
    "color": [
     36,
     25,
     24
    ]
   },
   {
    "position": 0.207,
    "color": [
     55,
     47,
     68
    ]
   },
   {
    "position": 0.317,
    "color": [
     134,
     64,
     60
    ]
   },
   {
    "position": 0.512,
    "color": [
     147,
     124,
     101
    ]
   },
   {
    "position": 1,
    "color": [
     168,
     146,
     131
    ]
   }
  ]
 },
 {
  "name": "reel 80",
  "stops": [
   {
    "position": 0,
    "color": [
     60,
     61,
     48
    ]
   },
   {
    "position": 0.305,
    "color": [
     152,
     31,
     29
    ]
   },
   {
    "position": 0.424,
    "color": [
     105,
     97,
     89
    ]
   },
   {
    "position": 0.588,
    "color": [
     160,
     141,
     120
    ]
   },
   {
    "position": 1,
    "color": [
     191,
     180,
     163
    ]
   }
  ]
 },
 {
  "name": "reel 81",
  "stops": [
   {
    "position": 0,
    "color": [
     69,
     51,
     42
    ]
   },
   {
    "position": 0.417,
    "color": [
     106,
     98,
     94
    ]
   },
   {
    "position": 0.647,
    "color": [
     190,
     104,
     98
    ]
   },
   {
    "position": 0.821,
    "color": [
     144,
     149,
     142
    ]
   },
   {
    "position": 1,
    "color": [
     219,
     177,
     156
    ]
   }
  ]
 },
 {
  "name": "reel 82",
  "stops": [
   {
    "position": 0,
    "color": [
     40,
     41,
     42
    ]
   },
   {
    "position": 0.477,
    "color": [
     79,
     27,
     29
    ]
   },
   {
    "position": 0.752,
    "color": [
     99,
     45,
     36
    ]
   },
   {
    "position": 0.915,
    "color": [
     149,
     90,
     80
    ]
   },
   {
    "position": 1,
    "color": [
     119,
     114,
     118
    ]
   }
  ]
 },
 {
  "name": "reel 83",
  "stops": [
   {
    "position": 0,
    "color": [
     12,
     10,
     5
    ]
   },
   {
    "position": 0.424,
    "color": [
     38,
     38,
     48
    ]
   },
   {
    "position": 0.566,
    "color": [
     75,
     84,
     117
    ]
   },
   {
    "position": 0.683,
    "color": [
     145,
     71,
     58
    ]
   },
   {
    "position": 1,
    "color": [
     168,
     126,
     160
    ]
   }
  ]
 },
 {
  "name": "reel 84",
  "stops": [
   {
    "position": 0,
    "color": [
     54,
     59,
     64
    ]
   },
   {
    "position": 0.278,
    "color": [
     81,
     88,
     91
    ]
   },
   {
    "position": 0.649,
    "color": [
     93,
     105,
     114
    ]
   },
   {
    "position": 0.874,
    "color": [
     65,
     122,
     205
    ]
   },
   {
    "position": 1,
    "color": [
     184,
     190,
     105
    ]
   }
  ]
 },
 {
  "name": "reel 85",
  "stops": [
   {
    "position": 0,
    "color": [
     44,
     56,
     38
    ]
   },
   {
    "position": 0.308,
    "color": [
     168,
     133,
     185
    ]
   },
   {
    "position": 0.507,
    "color": [
     166,
     212,
     44
    ]
   },
   {
    "position": 0.6,
    "color": [
     204,
     196,
     200
    ]
   },
   {
    "position": 1,
    "color": [
     226,
     225,
     228
    ]
   }
  ]
 },
 {
  "name": "reel 86",
  "stops": [
   {
    "position": 0,
    "color": [
     29,
     24,
     22
    ]
   },
   {
    "position": 0.466,
    "color": [
     7,
     51,
     69
    ]
   },
   {
    "position": 0.737,
    "color": [
     13,
     76,
     87
    ]
   },
   {
    "position": 0.888,
    "color": [
     75,
     63,
     58
    ]
   },
   {
    "position": 1,
    "color": [
     114,
     117,
     111
    ]
   }
  ]
 },
 {
  "name": "reel 87",
  "stops": [
   {
    "position": 0,
    "color": [
     84,
     64,
     42
    ]
   },
   {
    "position": 0.344,
    "color": [
     131,
     100,
     65
    ]
   },
   {
    "position": 0.547,
    "color": [
     171,
     148,
     113
    ]
   },
   {
    "position": 0.691,
    "color": [
     198,
     193,
     185
    ]
   },
   {
    "position": 1,
    "color": [
     223,
     221,
     218
    ]
   }
  ]
 },
 {
  "name": "reel 88",
  "stops": [
   {
    "position": 0,
    "color": [
     53,
     30,
     17
    ]
   },
   {
    "position": 0.205,
    "color": [
     106,
     61,
     42
    ]
   },
   {
    "position": 0.356,
    "color": [
     147,
     118,
     98
    ]
   },
   {
    "position": 0.574,
    "color": [
     185,
     165,
     150
    ]
   },
   {
    "position": 1,
    "color": [
     220,
     205,
     196
    ]
   }
  ]
 },
 {
  "name": "reel 89",
  "stops": [
   {
    "position": 0,
    "color": [
     57,
     73,
     88
    ]
   },
   {
    "position": 0.168,
    "color": [
     168,
     94,
     108
    ]
   },
   {
    "position": 0.321,
    "color": [
     136,
     130,
     154
    ]
   },
   {
    "position": 0.571,
    "color": [
     180,
     151,
     170
    ]
   },
   {
    "position": 1,
    "color": [
     220,
     205,
     214
    ]
   }
  ]
 },
 {
  "name": "reel 90",
  "stops": [
   {
    "position": 0,
    "color": [
     28,
     20,
     13
    ]
   },
   {
    "position": 0.244,
    "color": [
     49,
     35,
     25
    ]
   },
   {
    "position": 0.483,
    "color": [
     69,
     52,
     28
    ]
   },
   {
    "position": 0.699,
    "color": [
     88,
     73,
     29
    ]
   },
   {
    "position": 1,
    "color": [
     108,
     107,
     40
    ]
   }
  ]
 },
 {
  "name": "reel 91",
  "stops": [
   {
    "position": 0,
    "color": [
     15,
     19,
     24
    ]
   },
   {
    "position": 0.361,
    "color": [
     48,
     41,
     45
    ]
   },
   {
    "position": 0.589,
    "color": [
     101,
     45,
     32
    ]
   },
   {
    "position": 0.83,
    "color": [
     116,
     74,
     66
    ]
   },
   {
    "position": 1,
    "color": [
     151,
     118,
     119
    ]
   }
  ]
 },
 {
  "name": "reel 92",
  "stops": [
   {
    "position": 0,
    "color": [
     46,
     49,
     65
    ]
   },
   {
    "position": 0.374,
    "color": [
     118,
     82,
     56
    ]
   },
   {
    "position": 0.54,
    "color": [
     99,
     100,
     111
    ]
   },
   {
    "position": 0.732,
    "color": [
     165,
     150,
     128
    ]
   },
   {
    "position": 1,
    "color": [
     184,
     178,
     159
    ]
   }
  ]
 },
 {
  "name": "reel 93",
  "stops": [
   {
    "position": 0,
    "color": [
     26,
     97,
     139
    ]
   },
   {
    "position": 0.205,
    "color": [
     91,
     163,
     186
    ]
   },
   {
    "position": 0.279,
    "color": [
     173,
     215,
     227
    ]
   },
   {
    "position": 0.366,
    "color": [
     223,
     238,
     243
    ]
   },
   {
    "position": 1,
    "color": [
     248,
     249,
     249
    ]
   }
  ]
 },
 {
  "name": "reel 94",
  "stops": [
   {
    "position": 0,
    "color": [
     25,
     24,
     40
    ]
   },
   {
    "position": 0.361,
    "color": [
     76,
     47,
     89
    ]
   },
   {
    "position": 0.522,
    "color": [
     188,
     58,
     126
    ]
   },
   {
    "position": 0.624,
    "color": [
     137,
     133,
     136
    ]
   },
   {
    "position": 1,
    "color": [
     220,
     220,
     222
    ]
   }
  ]
 },
 {
  "name": "reel 95",
  "stops": [
   {
    "position": 0,
    "color": [
     238,
     122,
     210
    ]
   },
   {
    "position": 0.216,
    "color": [
     209,
     175,
     196
    ]
   },
   {
    "position": 0.288,
    "color": [
     233,
     207,
     222
    ]
   },
   {
    "position": 0.38,
    "color": [
     244,
     236,
     235
    ]
   },
   {
    "position": 1,
    "color": [
     250,
     249,
     240
    ]
   }
  ]
 },
 {
  "name": "reel 96",
  "stops": [
   {
    "position": 0,
    "color": [
     32,
     60,
     101
    ]
   },
   {
    "position": 0.417,
    "color": [
     155,
     113,
     91
    ]
   },
   {
    "position": 1,
    "color": [
     253,
     253,
     254
    ]
   }
  ]
 },
 {
  "name": "reel 97",
  "stops": [
   {
    "position": 0,
    "color": [
     46,
     37,
     143
    ]
   },
   {
    "position": 0.195,
    "color": [
     105,
     99,
     177
    ]
   },
   {
    "position": 0.309,
    "color": [
     152,
     150,
     202
    ]
   },
   {
    "position": 0.454,
    "color": [
     194,
     195,
     203
    ]
   },
   {
    "position": 1,
    "color": [
     211,
     212,
     213
    ]
   }
  ]
 },
 {
  "name": "reel 98",
  "stops": [
   {
    "position": 0,
    "color": [
     28,
     20,
     19
    ]
   },
   {
    "position": 0.264,
    "color": [
     57,
     43,
     39
    ]
   },
   {
    "position": 0.512,
    "color": [
     94,
     49,
     48
    ]
   },
   {
    "position": 0.823,
    "color": [
     112,
     66,
     65
    ]
   },
   {
    "position": 1,
    "color": [
     147,
     126,
     124
    ]
   }
  ]
 },
 {
  "name": "reel 99",
  "stops": [
   {
    "position": 0,
    "color": [
     51,
     46,
     40
    ]
   },
   {
    "position": 0.332,
    "color": [
     75,
     67,
     58
    ]
   },
   {
    "position": 0.566,
    "color": [
     103,
     93,
     81
    ]
   },
   {
    "position": 0.781,
    "color": [
     134,
     134,
     115
    ]
   },
   {
    "position": 1,
    "color": [
     206,
     169,
     115
    ]
   }
  ]
 },
 {
  "name": "reel 100",
  "stops": [
   {
    "position": 0,
    "color": [
     52,
     47,
     35
    ]
   },
   {
    "position": 0.22,
    "color": [
     92,
     81,
     62
    ]
   },
   {
    "position": 0.427,
    "color": [
     136,
     121,
     100
    ]
   },
   {
    "position": 0.668,
    "color": [
     172,
     157,
     140
    ]
   },
   {
    "position": 1,
    "color": [
     196,
     192,
     191
    ]
   }
  ]
 },
 {
  "name": "reel 101",
  "stops": [
   {
    "position": 0,
    "color": [
     32,
     30,
     30
    ]
   },
   {
    "position": 0.349,
    "color": [
     78,
     73,
     66
    ]
   },
   {
    "position": 0.505,
    "color": [
     196,
     54,
     21
    ]
   },
   {
    "position": 0.678,
    "color": [
     137,
     129,
     110
    ]
   },
   {
    "position": 1,
    "color": [
     205,
     208,
     201
    ]
   }
  ]
 },
 {
  "name": "reel 102",
  "stops": [
   {
    "position": 0,
    "color": [
     61,
     45,
     55
    ]
   },
   {
    "position": 0.133,
    "color": [
     147,
     82,
     93
    ]
   },
   {
    "position": 0.32,
    "color": [
     149,
     131,
     150
    ]
   },
   {
    "position": 0.603,
    "color": [
     195,
     163,
     171
    ]
   },
   {
    "position": 1,
    "color": [
     222,
     207,
     216
    ]
   }
  ]
 },
 {
  "name": "reel 103",
  "stops": [
   {
    "position": 0,
    "color": [
     25,
     15,
     21
    ]
   },
   {
    "position": 0.514,
    "color": [
     85,
     48,
     42
    ]
   },
   {
    "position": 0.7,
    "color": [
     128,
     77,
     65
    ]
   },
   {
    "position": 0.884,
    "color": [
     155,
     115,
     97
    ]
   },
   {
    "position": 1,
    "color": [
     180,
     157,
     140
    ]
   }
  ]
 },
 {
  "name": "reel 104",
  "stops": [
   {
    "position": 0,
    "color": [
     101,
     94,
     79
    ]
   },
   {
    "position": 0.25,
    "color": [
     189,
     175,
     111
    ]
   },
   {
    "position": 0.42,
    "color": [
     170,
     187,
     199
    ]
   },
   {
    "position": 0.535,
    "color": [
     225,
     225,
     232
    ]
   },
   {
    "position": 1,
    "color": [
     251,
     251,
     251
    ]
   }
  ]
 },
 {
  "name": "reel 105",
  "stops": [
   {
    "position": 0,
    "color": [
     197,
     1,
     26
    ]
   },
   {
    "position": 0.347,
    "color": [
     148,
     146,
     147
    ]
   },
   {
    "position": 1,
    "color": [
     181,
     181,
     181
    ]
   }
  ]
 },
 {
  "name": "reel 106",
  "stops": [
   {
    "position": 0,
    "color": [
     100,
     68,
     61
    ]
   },
   {
    "position": 0.221,
    "color": [
     175,
     107,
     101
    ]
   },
   {
    "position": 0.359,
    "color": [
     137,
     128,
     122
    ]
   },
   {
    "position": 0.554,
    "color": [
     185,
     165,
     156
    ]
   },
   {
    "position": 1,
    "color": [
     208,
     203,
     196
    ]
   }
  ]
 },
 {
  "name": "reel 107",
  "stops": [
   {
    "position": 0,
    "color": [
     38,
     27,
     54
    ]
   },
   {
    "position": 0.214,
    "color": [
     89,
     56,
     93
    ]
   },
   {
    "position": 0.363,
    "color": [
     132,
     90,
     115
    ]
   },
   {
    "position": 0.692,
    "color": [
     150,
     127,
     139
    ]
   },
   {
    "position": 1,
    "color": [
     154,
     152,
     178
    ]
   }
  ]
 },
 {
  "name": "reel 108",
  "stops": [
   {
    "position": 0,
    "color": [
     4,
     8,
     2
    ]
   },
   {
    "position": 0.37,
    "color": [
     34,
     29,
     19
    ]
   },
   {
    "position": 0.574,
    "color": [
     70,
     51,
     31
    ]
   },
   {
    "position": 0.771,
    "color": [
     99,
     94,
     38
    ]
   },
   {
    "position": 1,
    "color": [
     144,
     146,
     64
    ]
   }
  ]
 },
 {
  "name": "reel 109",
  "stops": [
   {
    "position": 0,
    "color": [
     85,
     57,
     55
    ]
   },
   {
    "position": 0.261,
    "color": [
     146,
     125,
     140
    ]
   },
   {
    "position": 0.502,
    "color": [
     179,
     153,
     168
    ]
   },
   {
    "position": 0.693,
    "color": [
     205,
     182,
     196
    ]
   },
   {
    "position": 1,
    "color": [
     224,
     210,
     219
    ]
   }
  ]
 },
 {
  "name": "reel 110",
  "stops": [
   {
    "position": 0,
    "color": [
     100,
     75,
     19
    ]
   },
   {
    "position": 0.126,
    "color": [
     121,
     113,
     101
    ]
   },
   {
    "position": 0.198,
    "color": [
     169,
     141,
     40
    ]
   },
   {
    "position": 0.334,
    "color": [
     154,
     149,
     137
    ]
   },
   {
    "position": 1,
    "color": [
     185,
     182,
     168
    ]
   }
  ]
 },
 {
  "name": "reel 111",
  "stops": [
   {
    "position": 0,
    "color": [
     83,
     41,
     56
    ]
   },
   {
    "position": 0.346,
    "color": [
     92,
     77,
     89
    ]
   },
   {
    "position": 0.56,
    "color": [
     130,
     107,
     115
    ]
   },
   {
    "position": 0.724,
    "color": [
     175,
     155,
     149
    ]
   },
   {
    "position": 1,
    "color": [
     205,
     195,
     184
    ]
   }
  ]
 },
 {
  "name": "reel 112",
  "stops": [
   {
    "position": 0,
    "color": [
     66,
     69,
     79
    ]
   },
   {
    "position": 0.204,
    "color": [
     144,
     119,
     137
    ]
   },
   {
    "position": 0.449,
    "color": [
     167,
     147,
     165
    ]
   },
   {
    "position": 0.668,
    "color": [
     199,
     173,
     190
    ]
   },
   {
    "position": 1,
    "color": [
     223,
     209,
     216
    ]
   }
  ]
 },
 {
  "name": "reel 113",
  "stops": [
   {
    "position": 0,
    "color": [
     8,
     16,
     15
    ]
   },
   {
    "position": 0.264,
    "color": [
     29,
     33,
     34
    ]
   },
   {
    "position": 0.47,
    "color": [
     69,
     41,
     36
    ]
   },
   {
    "position": 0.676,
    "color": [
     108,
     60,
     49
    ]
   },
   {
    "position": 1,
    "color": [
     137,
     101,
     94
    ]
   }
  ]
 },
 {
  "name": "reel 114",
  "stops": [
   {
    "position": 0,
    "color": [
     40,
     106,
     50
    ]
   },
   {
    "position": 0.18,
    "color": [
     119,
     151,
     131
    ]
   },
   {
    "position": 0.282,
    "color": [
     190,
     201,
     173
    ]
   },
   {
    "position": 0.441,
    "color": [
     227,
     225,
     219
    ]
   },
   {
    "position": 1,
    "color": [
     244,
     241,
     240
    ]
   }
  ]
 },
 {
  "name": "reel 115",
  "stops": [
   {
    "position": 0,
    "color": [
     53,
     56,
     20
    ]
   },
   {
    "position": 0.384,
    "color": [
     96,
     91,
     74
    ]
   },
   {
    "position": 0.7,
    "color": [
     100,
     107,
     47
    ]
   },
   {
    "position": 0.821,
    "color": [
     163,
     131,
     126
    ]
   },
   {
    "position": 1,
    "color": [
     222,
     218,
     219
    ]
   }
  ]
 },
 {
  "name": "reel 116",
  "stops": [
   {
    "position": 0,
    "color": [
     69,
     79,
     51
    ]
   },
   {
    "position": 0.394,
    "color": [
     96,
     107,
     76
    ]
   },
   {
    "position": 0.638,
    "color": [
     130,
     128,
     106
    ]
   },
   {
    "position": 0.819,
    "color": [
     173,
     154,
     146
    ]
   },
   {
    "position": 1,
    "color": [
     206,
     188,
     183
    ]
   }
  ]
 },
 {
  "name": "reel 117",
  "stops": [
   {
    "position": 0,
    "color": [
     18,
     13,
     16
    ]
   },
   {
    "position": 0.285,
    "color": [
     98,
     82,
     90
    ]
   },
   {
    "position": 0.567,
    "color": [
     157,
     136,
     150
    ]
   },
   {
    "position": 0.786,
    "color": [
     160,
     194,
     91
    ]
   },
   {
    "position": 1,
    "color": [
     204,
     177,
     191
    ]
   }
  ]
 },
 {
  "name": "reel 118",
  "stops": [
   {
    "position": 0,
    "color": [
     5,
     17,
     32
    ]
   },
   {
    "position": 0.257,
    "color": [
     17,
     32,
     62
    ]
   },
   {
    "position": 0.402,
    "color": [
     43,
     63,
     106
    ]
   },
   {
    "position": 0.598,
    "color": [
     118,
     126,
     148
    ]
   },
   {
    "position": 1,
    "color": [
     170,
     179,
     198
    ]
   }
  ]
 },
 {
  "name": "reel 119",
  "stops": [
   {
    "position": 0,
    "color": [
     125,
     85,
     75
    ]
   },
   {
    "position": 0.201,
    "color": [
     147,
     130,
     117
    ]
   },
   {
    "position": 0.402,
    "color": [
     168,
     156,
     141
    ]
   },
   {
    "position": 0.612,
    "color": [
     185,
     178,
     160
    ]
   },
   {
    "position": 1,
    "color": [
     200,
     193,
     177
    ]
   }
  ]
 },
 {
  "name": "reel 120",
  "stops": [
   {
    "position": 0,
    "color": [
     127,
     67,
     73
    ]
   },
   {
    "position": 0.402,
    "color": [
     127,
     135,
     135
    ]
   },
   {
    "position": 0.584,
    "color": [
     168,
     161,
     157
    ]
   },
   {
    "position": 0.742,
    "color": [
     195,
     194,
     192
    ]
   },
   {
    "position": 1,
    "color": [
     217,
     217,
     218
    ]
   }
  ]
 },
 {
  "name": "reel 121",
  "stops": [
   {
    "position": 0,
    "color": [
     55,
     53,
     42
    ]
   },
   {
    "position": 0.34,
    "color": [
     126,
     86,
     66
    ]
   },
   {
    "position": 0.492,
    "color": [
     138,
     142,
     121
    ]
   },
   {
    "position": 0.624,
    "color": [
     185,
     179,
     171
    ]
   },
   {
    "position": 1,
    "color": [
     214,
     216,
     218
    ]
   }
  ]
 },
 {
  "name": "reel 122",
  "stops": [
   {
    "position": 0,
    "color": [
     135,
     33,
     48
    ]
   },
   {
    "position": 0.359,
    "color": [
     71,
     78,
     78
    ]
   },
   {
    "position": 0.741,
    "color": [
     118,
     126,
     120
    ]
   },
   {
    "position": 1,
    "color": [
     195,
     204,
     195
    ]
   }
  ]
 },
 {
  "name": "reel 123",
  "stops": [
   {
    "position": 0,
    "color": [
     38,
     50,
     66
    ]
   },
   {
    "position": 0.174,
    "color": [
     59,
     69,
     87
    ]
   },
   {
    "position": 0.387,
    "color": [
     76,
     82,
     101
    ]
   },
   {
    "position": 0.639,
    "color": [
     137,
     127,
     139
    ]
   },
   {
    "position": 1,
    "color": [
     169,
     176,
     191
    ]
   }
  ]
 },
 {
  "name": "reel 124",
  "stops": [
   {
    "position": 0,
    "color": [
     48,
     38,
     41
    ]
   },
   {
    "position": 0.206,
    "color": [
     107,
     66,
     39
    ]
   },
   {
    "position": 0.334,
    "color": [
     118,
     107,
     96
    ]
   },
   {
    "position": 0.485,
    "color": [
     146,
     139,
     125
    ]
   },
   {
    "position": 1,
    "color": [
     161,
     158,
     142
    ]
   }
  ]
 },
 {
  "name": "reel 125",
  "stops": [
   {
    "position": 0,
    "color": [
     31,
     26,
     27
    ]
   },
   {
    "position": 0.301,
    "color": [
     60,
     45,
     40
    ]
   },
   {
    "position": 0.578,
    "color": [
     95,
     62,
     45
    ]
   },
   {
    "position": 0.825,
    "color": [
     104,
     91,
     83
    ]
   },
   {
    "position": 1,
    "color": [
     111,
     120,
     125
    ]
   }
  ]
 },
 {
  "name": "reel 126",
  "stops": [
   {
    "position": 0,
    "color": [
     59,
     38,
     72
    ]
   },
   {
    "position": 0.257,
    "color": [
     93,
     129,
     143
    ]
   },
   {
    "position": 0.366,
    "color": [
     155,
     113,
     79
    ]
   },
   {
    "position": 0.454,
    "color": [
     209,
     195,
     193
    ]
   },
   {
    "position": 1,
    "color": [
     253,
     252,
     251
    ]
   }
  ]
 },
 {
  "name": "reel 127",
  "stops": [
   {
    "position": 0,
    "color": [
     25,
     25,
     21
    ]
   },
   {
    "position": 0.508,
    "color": [
     59,
     70,
     46
    ]
   },
   {
    "position": 0.636,
    "color": [
     99,
     103,
     84
    ]
   },
   {
    "position": 0.786,
    "color": [
     142,
     142,
     147
    ]
   },
   {
    "position": 1,
    "color": [
     216,
     116,
     132
    ]
   }
  ]
 },
 {
  "name": "reel 128",
  "stops": [
   {
    "position": 0,
    "color": [
     50,
     42,
     43
    ]
   },
   {
    "position": 0.32,
    "color": [
     94,
     79,
     76
    ]
   },
   {
    "position": 0.472,
    "color": [
     158,
     57,
     62
    ]
   },
   {
    "position": 0.634,
    "color": [
     147,
     128,
     121
    ]
   },
   {
    "position": 1,
    "color": [
     170,
     161,
     162
    ]
   }
  ]
 },
 {
  "name": "reel 129",
  "stops": [
   {
    "position": 0,
    "color": [
     48,
     30,
     22
    ]
   },
   {
    "position": 0.418,
    "color": [
     99,
     77,
     62
    ]
   },
   {
    "position": 0.596,
    "color": [
     142,
     119,
     103
    ]
   },
   {
    "position": 0.778,
    "color": [
     166,
     144,
     129
    ]
   },
   {
    "position": 1,
    "color": [
     190,
     167,
     153
    ]
   }
  ]
 },
 {
  "name": "reel 130",
  "stops": [
   {
    "position": 0,
    "color": [
     73,
     68,
     72
    ]
   },
   {
    "position": 0.188,
    "color": [
     109,
     96,
     96
    ]
   },
   {
    "position": 0.436,
    "color": [
     119,
     118,
     126
    ]
   },
   {
    "position": 0.734,
    "color": [
     145,
     142,
     145
    ]
   },
   {
    "position": 1,
    "color": [
     179,
     174,
     179
    ]
   }
  ]
 },
 {
  "name": "reel 131",
  "stops": [
   {
    "position": 0,
    "color": [
     47,
     42,
     40
    ]
   },
   {
    "position": 0.416,
    "color": [
     87,
     84,
     77
    ]
   },
   {
    "position": 0.778,
    "color": [
     146,
     145,
     124
    ]
   },
   {
    "position": 1,
    "color": [
     183,
     204,
     196
    ]
   }
  ]
 },
 {
  "name": "reel 132",
  "stops": [
   {
    "position": 0,
    "color": [
     42,
     47,
     47
    ]
   },
   {
    "position": 0.333,
    "color": [
     99,
     100,
     69
    ]
   },
   {
    "position": 0.603,
    "color": [
     86,
     104,
     121
    ]
   },
   {
    "position": 0.847,
    "color": [
     128,
     135,
     123
    ]
   },
   {
    "position": 1,
    "color": [
     161,
     177,
     181
    ]
   }
  ]
 },
 {
  "name": "reel 133",
  "stops": [
   {
    "position": 0,
    "color": [
     45,
     39,
     34
    ]
   },
   {
    "position": 0.318,
    "color": [
     86,
     81,
     72
    ]
   },
   {
    "position": 0.67,
    "color": [
     125,
     131,
     126
    ]
   },
   {
    "position": 0.832,
    "color": [
     174,
     140,
     93
    ]
   },
   {
    "position": 1,
    "color": [
     191,
     205,
     195
    ]
   }
  ]
 },
 {
  "name": "reel 134",
  "stops": [
   {
    "position": 0,
    "color": [
     22,
     17,
     22
    ]
   },
   {
    "position": 0.264,
    "color": [
     35,
     31,
     45
    ]
   },
   {
    "position": 0.505,
    "color": [
     76,
     52,
     49
    ]
   },
   {
    "position": 0.662,
    "color": [
     118,
     79,
     77
    ]
   },
   {
    "position": 1,
    "color": [
     164,
     107,
     108
    ]
   }
  ]
 },
 {
  "name": "reel 135",
  "stops": [
   {
    "position": 0,
    "color": [
     19,
     16,
     14
    ]
   },
   {
    "position": 0.382,
    "color": [
     39,
     32,
     23
    ]
   },
   {
    "position": 0.63,
    "color": [
     63,
     53,
     38
    ]
   },
   {
    "position": 0.795,
    "color": [
     103,
     87,
     62
    ]
   },
   {
    "position": 1,
    "color": [
     178,
     124,
     77
    ]
   }
  ]
 },
 {
  "name": "reel 136",
  "stops": [
   {
    "position": 0,
    "color": [
     118,
     106,
     97
    ]
   },
   {
    "position": 0.252,
    "color": [
     125,
     136,
     145
    ]
   },
   {
    "position": 0.5,
    "color": [
     167,
     160,
     151
    ]
   },
   {
    "position": 0.736,
    "color": [
     204,
     197,
     191
    ]
   },
   {
    "position": 1,
    "color": [
     234,
     228,
     225
    ]
   }
  ]
 },
 {
  "name": "reel 137",
  "stops": [
   {
    "position": 0,
    "color": [
     25,
     26,
     20
    ]
   },
   {
    "position": 0.337,
    "color": [
     54,
     52,
     38
    ]
   },
   {
    "position": 0.545,
    "color": [
     99,
     97,
     66
    ]
   },
   {
    "position": 0.752,
    "color": [
     140,
     137,
     98
    ]
   },
   {
    "position": 1,
    "color": [
     168,
     175,
     150
    ]
   }
  ]
 },
 {
  "name": "reel 138",
  "stops": [
   {
    "position": 0,
    "color": [
     34,
     23,
     27
    ]
   },
   {
    "position": 0.26,
    "color": [
     104,
     77,
     75
    ]
   },
   {
    "position": 0.451,
    "color": [
     156,
     126,
     113
    ]
   },
   {
    "position": 0.685,
    "color": [
     175,
     161,
     153
    ]
   },
   {
    "position": 1,
    "color": [
     205,
     198,
     203
    ]
   }
  ]
 },
 {
  "name": "reel 139",
  "stops": [
   {
    "position": 0,
    "color": [
     31,
     37,
     20
    ]
   },
   {
    "position": 0.476,
    "color": [
     63,
     64,
     41
    ]
   },
   {
    "position": 0.689,
    "color": [
     104,
     93,
     60
    ]
   },
   {
    "position": 0.848,
    "color": [
     162,
     145,
     86
    ]
   },
   {
    "position": 1,
    "color": [
     193,
     208,
     208
    ]
   }
  ]
 },
 {
  "name": "reel 140",
  "stops": [
   {
    "position": 0,
    "color": [
     57,
     48,
     44
    ]
   },
   {
    "position": 0.32,
    "color": [
     36,
     55,
     84
    ]
   },
   {
    "position": 0.55,
    "color": [
     89,
     88,
     88
    ]
   },
   {
    "position": 0.819,
    "color": [
     112,
     117,
     125
    ]
   },
   {
    "position": 1,
    "color": [
     148,
     151,
     167
    ]
   }
  ]
 },
 {
  "name": "reel 141",
  "stops": [
   {
    "position": 0,
    "color": [
     52,
     41,
     36
    ]
   },
   {
    "position": 0.281,
    "color": [
     119,
     98,
     86
    ]
   },
   {
    "position": 0.484,
    "color": [
     149,
     138,
     124
    ]
   },
   {
    "position": 0.744,
    "color": [
     170,
     161,
     148
    ]
   },
   {
    "position": 1,
    "color": [
     200,
     180,
     170
    ]
   }
  ]
 },
 {
  "name": "reel 142",
  "stops": [
   {
    "position": 0,
    "color": [
     38,
     44,
     45
    ]
   },
   {
    "position": 0.327,
    "color": [
     75,
     79,
     67
    ]
   },
   {
    "position": 0.575,
    "color": [
     85,
     102,
     119
    ]
   },
   {
    "position": 0.801,
    "color": [
     124,
     125,
     84
    ]
   },
   {
    "position": 1,
    "color": [
     152,
     165,
     167
    ]
   }
  ]
 },
 {
  "name": "reel 143",
  "stops": [
   {
    "position": 0,
    "color": [
     68,
     51,
     41
    ]
   },
   {
    "position": 0.246,
    "color": [
     123,
     88,
     77
    ]
   },
   {
    "position": 0.387,
    "color": [
     181,
     135,
     124
    ]
   },
   {
    "position": 0.503,
    "color": [
     217,
     184,
     179
    ]
   },
   {
    "position": 1,
    "color": [
     252,
     251,
     249
    ]
   }
  ]
 },
 {
  "name": "reel 144",
  "stops": [
   {
    "position": 0,
    "color": [
     23,
     22,
     26
    ]
   },
   {
    "position": 0.321,
    "color": [
     44,
     47,
     65
    ]
   },
   {
    "position": 0.505,
    "color": [
     99,
     82,
     113
    ]
   },
   {
    "position": 0.777,
    "color": [
     107,
     97,
     131
    ]
   },
   {
    "position": 1,
    "color": [
     121,
     128,
     166
    ]
   }
  ]
 },
 {
  "name": "reel 145",
  "stops": [
   {
    "position": 0,
    "color": [
     145,
     119,
     148
    ]
   },
   {
    "position": 0.152,
    "color": [
     157,
     131,
     158
    ]
   },
   {
    "position": 0.361,
    "color": [
     184,
     159,
     180
    ]
   },
   {
    "position": 0.596,
    "color": [
     212,
     190,
     207
    ]
   },
   {
    "position": 1,
    "color": [
     227,
     210,
     223
    ]
   }
  ]
 },
 {
  "name": "reel 146",
  "stops": [
   {
    "position": 0,
    "color": [
     114,
     106,
     114
    ]
   },
   {
    "position": 0.253,
    "color": [
     161,
     146,
     154
    ]
   },
   {
    "position": 0.55,
    "color": [
     204,
     160,
     168
    ]
   },
   {
    "position": 0.727,
    "color": [
     204,
     194,
     191
    ]
   },
   {
    "position": 1,
    "color": [
     221,
     220,
     216
    ]
   }
  ]
 },
 {
  "name": "reel 147",
  "stops": [
   {
    "position": 0,
    "color": [
     141,
     113,
     97
    ]
   },
   {
    "position": 0.188,
    "color": [
     192,
     176,
     173
    ]
   },
   {
    "position": 0.303,
    "color": [
     202,
     193,
     101
    ]
   },
   {
    "position": 0.41,
    "color": [
     228,
     219,
     217
    ]
   },
   {
    "position": 1,
    "color": [
     253,
     253,
     253
    ]
   }
  ]
 },
 {
  "name": "reel 148",
  "stops": [
   {
    "position": 0,
    "color": [
     50,
     26,
     22
    ]
   },
   {
    "position": 0.202,
    "color": [
     83,
     15,
     18
    ]
   },
   {
    "position": 0.372,
    "color": [
     89,
     77,
     66
    ]
   },
   {
    "position": 0.636,
    "color": [
     126,
     121,
     106
    ]
   },
   {
    "position": 1,
    "color": [
     168,
     166,
     161
    ]
   }
  ]
 },
 {
  "name": "reel 149",
  "stops": [
   {
    "position": 0,
    "color": [
     128,
     78,
     88
    ]
   },
   {
    "position": 0.181,
    "color": [
     159,
     125,
     134
    ]
   },
   {
    "position": 0.288,
    "color": [
     185,
     166,
     167
    ]
   },
   {
    "position": 0.362,
    "color": [
     201,
     194,
     193
    ]
   },
   {
    "position": 1,
    "color": [
     210,
     210,
     210
    ]
   }
  ]
 },
 {
  "name": "reel 150",
  "stops": [
   {
    "position": 0,
    "color": [
     39,
     50,
     50
    ]
   },
   {
    "position": 0.347,
    "color": [
     90,
     98,
     71
    ]
   },
   {
    "position": 0.542,
    "color": [
     131,
     138,
     121
    ]
   },
   {
    "position": 0.726,
    "color": [
     161,
     171,
     170
    ]
   },
   {
    "position": 1,
    "color": [
     217,
     215,
     214
    ]
   }
  ]
 },
 {
  "name": "reel 151",
  "stops": [
   {
    "position": 0,
    "color": [
     142,
     129,
     124
    ]
   },
   {
    "position": 0.255,
    "color": [
     207,
     177,
     149
    ]
   },
   {
    "position": 0.412,
    "color": [
     219,
     205,
     201
    ]
   },
   {
    "position": 0.528,
    "color": [
     238,
     235,
     235
    ]
   },
   {
    "position": 1,
    "color": [
     247,
     245,
     249
    ]
   }
  ]
 },
 {
  "name": "reel 152",
  "stops": [
   {
    "position": 0,
    "color": [
     84,
     90,
     66
    ]
   },
   {
    "position": 0.31,
    "color": [
     109,
     116,
     91
    ]
   },
   {
    "position": 0.529,
    "color": [
     133,
     141,
     116
    ]
   },
   {
    "position": 0.708,
    "color": [
     154,
     161,
     137
    ]
   },
   {
    "position": 1,
    "color": [
     164,
     168,
     164
    ]
   }
  ]
 },
 {
  "name": "reel 153",
  "stops": [
   {
    "position": 0,
    "color": [
     13,
     7,
     5
    ]
   },
   {
    "position": 0.422,
    "color": [
     33,
     24,
     16
    ]
   },
   {
    "position": 0.564,
    "color": [
     62,
     42,
     33
    ]
   },
   {
    "position": 0.761,
    "color": [
     92,
     59,
     45
    ]
   },
   {
    "position": 1,
    "color": [
     133,
     92,
     68
    ]
   }
  ]
 },
 {
  "name": "reel 154",
  "stops": [
   {
    "position": 0,
    "color": [
     44,
     36,
     31
    ]
   },
   {
    "position": 0.168,
    "color": [
     111,
     96,
     97
    ]
   },
   {
    "position": 0.369,
    "color": [
     155,
     132,
     133
    ]
   },
   {
    "position": 0.596,
    "color": [
     189,
     177,
     176
    ]
   },
   {
    "position": 1,
    "color": [
     205,
     210,
     213
    ]
   }
  ]
 },
 {
  "name": "reel 155",
  "stops": [
   {
    "position": 0,
    "color": [
     110,
     112,
     101
    ]
   },
   {
    "position": 0.25,
    "color": [
     121,
     123,
     109
    ]
   },
   {
    "position": 0.459,
    "color": [
     141,
     143,
     118
    ]
   },
   {
    "position": 0.717,
    "color": [
     155,
     160,
     128
    ]
   },
   {
    "position": 1,
    "color": [
     207,
     208,
     199
    ]
   }
  ]
 },
 {
  "name": "reel 156",
  "stops": [
   {
    "position": 0,
    "color": [
     55,
     49,
     36
    ]
   },
   {
    "position": 0.347,
    "color": [
     87,
     77,
     63
    ]
   },
   {
    "position": 0.603,
    "color": [
     105,
     101,
     89
    ]
   },
   {
    "position": 0.784,
    "color": [
     132,
     129,
     109
    ]
   },
   {
    "position": 1,
    "color": [
     153,
     151,
     136
    ]
   }
  ]
 },
 {
  "name": "reel 157",
  "stops": [
   {
    "position": 0,
    "color": [
     43,
     42,
     40
    ]
   },
   {
    "position": 0.36,
    "color": [
     75,
     73,
     65
    ]
   },
   {
    "position": 0.538,
    "color": [
     119,
     107,
     93
    ]
   },
   {
    "position": 0.688,
    "color": [
     173,
     139,
     131
    ]
   },
   {
    "position": 1,
    "color": [
     203,
     184,
     178
    ]
   }
  ]
 },
 {
  "name": "reel 158",
  "stops": [
   {
    "position": 0,
    "color": [
     36,
     34,
     34
    ]
   },
   {
    "position": 0.338,
    "color": [
     82,
     78,
     72
    ]
   },
   {
    "position": 0.442,
    "color": [
     132,
     147,
     135
    ]
   },
   {
    "position": 0.564,
    "color": [
     165,
     181,
     189
    ]
   },
   {
    "position": 1,
    "color": [
     182,
     198,
     216
    ]
   }
  ]
 },
 {
  "name": "reel 159",
  "stops": [
   {
    "position": 0,
    "color": [
     48,
     41,
     30
    ]
   },
   {
    "position": 0.252,
    "color": [
     72,
     63,
     49
    ]
   },
   {
    "position": 0.494,
    "color": [
     102,
     91,
     74
    ]
   },
   {
    "position": 0.732,
    "color": [
     138,
     128,
     112
    ]
   },
   {
    "position": 1,
    "color": [
     197,
     194,
     181
    ]
   }
  ]
 },
 {
  "name": "reel 160",
  "stops": [
   {
    "position": 0,
    "color": [
     61,
     74,
     38
    ]
   },
   {
    "position": 0.244,
    "color": [
     92,
     105,
     69
    ]
   },
   {
    "position": 0.352,
    "color": [
     136,
     144,
     120
    ]
   },
   {
    "position": 0.526,
    "color": [
     175,
     179,
     162
    ]
   },
   {
    "position": 1,
    "color": [
     192,
     196,
     184
    ]
   }
  ]
 },
 {
  "name": "reel 161",
  "stops": [
   {
    "position": 0,
    "color": [
     44,
     41,
     43
    ]
   },
   {
    "position": 0.159,
    "color": [
     75,
     80,
     84
    ]
   },
   {
    "position": 0.46,
    "color": [
     105,
     114,
     119
    ]
   },
   {
    "position": 0.772,
    "color": [
     136,
     148,
     148
    ]
   },
   {
    "position": 1,
    "color": [
     190,
     203,
     205
    ]
   }
  ]
 },
 {
  "name": "reel 162",
  "stops": [
   {
    "position": 0,
    "color": [
     19,
     18,
     19
    ]
   },
   {
    "position": 0.279,
    "color": [
     65,
     49,
     51
    ]
   },
   {
    "position": 0.587,
    "color": [
     77,
     60,
     57
    ]
   },
   {
    "position": 0.797,
    "color": [
     91,
     69,
     63
    ]
   },
   {
    "position": 1,
    "color": [
     124,
     113,
     95
    ]
   }
  ]
 },
 {
  "name": "reel 163",
  "stops": [
   {
    "position": 0,
    "color": [
     46,
     43,
     46
    ]
   },
   {
    "position": 0.503,
    "color": [
     82,
     86,
     102
    ]
   },
   {
    "position": 0.751,
    "color": [
     107,
     97,
     80
    ]
   },
   {
    "position": 0.876,
    "color": [
     149,
     131,
     120
    ]
   },
   {
    "position": 1,
    "color": [
     195,
     177,
     155
    ]
   }
  ]
 },
 {
  "name": "reel 164",
  "stops": [
   {
    "position": 0,
    "color": [
     182,
     184,
     83
    ]
   },
   {
    "position": 0.154,
    "color": [
     191,
     196,
     157
    ]
   },
   {
    "position": 0.199,
    "color": [
     226,
     230,
     211
    ]
   },
   {
    "position": 0.25,
    "color": [
     246,
     249,
     242
    ]
   },
   {
    "position": 1,
    "color": [
     254,
     254,
     254
    ]
   }
  ]
 },
 {
  "name": "reel 165",
  "stops": [
   {
    "position": 0,
    "color": [
     117,
     68,
     74
    ]
   },
   {
    "position": 0.3,
    "color": [
     134,
     121,
     118
    ]
   },
   {
    "position": 0.421,
    "color": [
     157,
     149,
     148
    ]
   },
   {
    "position": 0.596,
    "color": [
     176,
     170,
     170
    ]
   },
   {
    "position": 1,
    "color": [
     200,
     198,
     199
    ]
   }
  ]
 },
 {
  "name": "reel 166",
  "stops": [
   {
    "position": 0,
    "color": [
     18,
     19,
     21
    ]
   },
   {
    "position": 0.521,
    "color": [
     54,
     44,
     38
    ]
   },
   {
    "position": 0.634,
    "color": [
     92,
     67,
     56
    ]
   },
   {
    "position": 0.796,
    "color": [
     108,
     79,
     67
    ]
   },
   {
    "position": 1,
    "color": [
     114,
     91,
     74
    ]
   }
  ]
 },
 {
  "name": "reel 167",
  "stops": [
   {
    "position": 0,
    "color": [
     54,
     37,
     40
    ]
   },
   {
    "position": 0.201,
    "color": [
     110,
     102,
     96
    ]
   },
   {
    "position": 0.377,
    "color": [
     147,
     142,
     134
    ]
   },
   {
    "position": 0.637,
    "color": [
     179,
     171,
     158
    ]
   },
   {
    "position": 1,
    "color": [
     201,
     201,
     195
    ]
   }
  ]
 },
 {
  "name": "reel 168",
  "stops": [
   {
    "position": 0,
    "color": [
     30,
     43,
     14
    ]
   },
   {
    "position": 0.381,
    "color": [
     46,
     61,
     28
    ]
   },
   {
    "position": 0.504,
    "color": [
     95,
     97,
     80
    ]
   },
   {
    "position": 0.66,
    "color": [
     161,
     160,
     133
    ]
   },
   {
    "position": 1,
    "color": [
     237,
     235,
     212
    ]
   }
  ]
 },
 {
  "name": "reel 169",
  "stops": [
   {
    "position": 0,
    "color": [
     14,
     10,
     10
    ]
   },
   {
    "position": 0.271,
    "color": [
     65,
     59,
     53
    ]
   },
   {
    "position": 0.43,
    "color": [
     116,
     99,
     82
    ]
   },
   {
    "position": 0.588,
    "color": [
     154,
     146,
     128
    ]
   },
   {
    "position": 1,
    "color": [
     190,
     185,
     169
    ]
   }
  ]
 },
 {
  "name": "reel 170",
  "stops": [
   {
    "position": 0,
    "color": [
     30,
     34,
     25
    ]
   },
   {
    "position": 0.211,
    "color": [
     75,
     87,
     62
    ]
   },
   {
    "position": 0.353,
    "color": [
     126,
     133,
     113
    ]
   },
   {
    "position": 0.587,
    "color": [
     200,
     201,
     183
    ]
   },
   {
    "position": 1,
    "color": [
     217,
     219,
     204
    ]
   }
  ]
 },
 {
  "name": "reel 171",
  "stops": [
   {
    "position": 0,
    "color": [
     11,
     13,
     9
    ]
   },
   {
    "position": 0.283,
    "color": [
     74,
     75,
     64
    ]
   },
   {
    "position": 0.478,
    "color": [
     107,
     105,
     90
    ]
   },
   {
    "position": 0.665,
    "color": [
     139,
     135,
     119
    ]
   },
   {
    "position": 1,
    "color": [
     196,
     184,
     169
    ]
   }
  ]
 },
 {
  "name": "reel 172",
  "stops": [
   {
    "position": 0,
    "color": [
     68,
     65,
     66
    ]
   },
   {
    "position": 0.419,
    "color": [
     110,
     107,
     104
    ]
   },
   {
    "position": 0.657,
    "color": [
     153,
     139,
     134
    ]
   },
   {
    "position": 0.825,
    "color": [
     192,
     173,
     163
    ]
   },
   {
    "position": 1,
    "color": [
     219,
     215,
     202
    ]
   }
  ]
 },
 {
  "name": "reel 173",
  "stops": [
   {
    "position": 0,
    "color": [
     43,
     30,
     23
    ]
   },
   {
    "position": 0.3,
    "color": [
     80,
     49,
     42
    ]
   },
   {
    "position": 0.466,
    "color": [
     107,
     78,
     70
    ]
   },
   {
    "position": 0.594,
    "color": [
     126,
     114,
     111
    ]
   },
   {
    "position": 1,
    "color": [
     152,
     150,
     148
    ]
   }
  ]
 },
 {
  "name": "reel 174",
  "stops": [
   {
    "position": 0,
    "color": [
     98,
     74,
     65
    ]
   },
   {
    "position": 0.127,
    "color": [
     202,
     120,
     100
    ]
   },
   {
    "position": 0.201,
    "color": [
     196,
     184,
     192
    ]
   },
   {
    "position": 0.532,
    "color": [
     254,
     252,
     253
    ]
   },
   {
    "position": 1,
    "color": [
     253,
     253,
     254
    ]
   }
  ]
 },
 {
  "name": "reel 175",
  "stops": [
   {
    "position": 0,
    "color": [
     31,
     29,
     27
    ]
   },
   {
    "position": 0.225,
    "color": [
     57,
     55,
     51
    ]
   },
   {
    "position": 0.486,
    "color": [
     80,
     83,
     85
    ]
   },
   {
    "position": 0.7,
    "color": [
     149,
     123,
     116
    ]
   },
   {
    "position": 1,
    "color": [
     180,
     168,
     159
    ]
   }
  ]
 },
 {
  "name": "reel 176",
  "stops": [
   {
    "position": 0,
    "color": [
     57,
     40,
     33
    ]
   },
   {
    "position": 0.167,
    "color": [
     149,
     119,
     100
    ]
   },
   {
    "position": 0.354,
    "color": [
     186,
     169,
     160
    ]
   },
   {
    "position": 0.613,
    "color": [
     203,
     199,
     198
    ]
   },
   {
    "position": 1,
    "color": [
     219,
     217,
     220
    ]
   }
  ]
 },
 {
  "name": "reel 177",
  "stops": [
   {
    "position": 0,
    "color": [
     77,
     30,
     35
    ]
   },
   {
    "position": 0.304,
    "color": [
     94,
     99,
     105
    ]
   },
   {
    "position": 0.596,
    "color": [
     135,
     141,
     145
    ]
   },
   {
    "position": 0.753,
    "color": [
     176,
     184,
     186
    ]
   },
   {
    "position": 1,
    "color": [
     207,
     213,
     216
    ]
   }
  ]
 },
 {
  "name": "reel 178",
  "stops": [
   {
    "position": 0,
    "color": [
     65,
     58,
     45
    ]
   },
   {
    "position": 0.226,
    "color": [
     89,
     83,
     69
    ]
   },
   {
    "position": 0.456,
    "color": [
     120,
     117,
     100
    ]
   },
   {
    "position": 0.739,
    "color": [
     156,
     153,
     141
    ]
   },
   {
    "position": 1,
    "color": [
     198,
     197,
     192
    ]
   }
  ]
 },
 {
  "name": "reel 179",
  "stops": [
   {
    "position": 0,
    "color": [
     21,
     24,
     21
    ]
   },
   {
    "position": 0.108,
    "color": [
     54,
     60,
     47
    ]
   },
   {
    "position": 0.326,
    "color": [
     81,
     77,
     69
    ]
   },
   {
    "position": 0.691,
    "color": [
     96,
     96,
     83
    ]
   },
   {
    "position": 1,
    "color": [
     133,
     140,
     117
    ]
   }
  ]
 },
 {
  "name": "reel 180",
  "stops": [
   {
    "position": 0,
    "color": [
     10,
     7,
     7
    ]
   },
   {
    "position": 0.305,
    "color": [
     52,
     50,
     42
    ]
   },
   {
    "position": 0.476,
    "color": [
     95,
     88,
     72
    ]
   },
   {
    "position": 0.692,
    "color": [
     128,
     123,
     107
    ]
   },
   {
    "position": 1,
    "color": [
     173,
     163,
     147
    ]
   }
  ]
 },
 {
  "name": "reel 181",
  "stops": [
   {
    "position": 0,
    "color": [
     46,
     38,
     26
    ]
   },
   {
    "position": 0.31,
    "color": [
     83,
     73,
     59
    ]
   },
   {
    "position": 0.487,
    "color": [
     113,
     96,
     78
    ]
   },
   {
    "position": 0.701,
    "color": [
     127,
     121,
     114
    ]
   },
   {
    "position": 1,
    "color": [
     151,
     143,
     138
    ]
   }
  ]
 },
 {
  "name": "reel 182",
  "stops": [
   {
    "position": 0,
    "color": [
     46,
     55,
     47
    ]
   },
   {
    "position": 0.379,
    "color": [
     103,
     92,
     93
    ]
   },
   {
    "position": 0.682,
    "color": [
     125,
     117,
     118
    ]
   },
   {
    "position": 0.811,
    "color": [
     159,
     145,
     151
    ]
   },
   {
    "position": 1,
    "color": [
     186,
     186,
     191
    ]
   }
  ]
 },
 {
  "name": "reel 183",
  "stops": [
   {
    "position": 0,
    "color": [
     86,
     75,
     71
    ]
   },
   {
    "position": 0.241,
    "color": [
     118,
     105,
     102
    ]
   },
   {
    "position": 0.554,
    "color": [
     155,
     139,
     135
    ]
   },
   {
    "position": 0.817,
    "color": [
     205,
     198,
     193
    ]
   },
   {
    "position": 1,
    "color": [
     226,
     219,
     214
    ]
   }
  ]
 },
 {
  "name": "reel 184",
  "stops": [
   {
    "position": 0,
    "color": [
     41,
     31,
     24
    ]
   },
   {
    "position": 0.167,
    "color": [
     66,
     58,
     49
    ]
   },
   {
    "position": 0.288,
    "color": [
     119,
     110,
     101
    ]
   },
   {
    "position": 0.414,
    "color": [
     169,
     159,
     148
    ]
   },
   {
    "position": 1,
    "color": [
     193,
     185,
     174
    ]
   }
  ]
 },
 {
  "name": "reel 185",
  "stops": [
   {
    "position": 0,
    "color": [
     27,
     22,
     18
    ]
   },
   {
    "position": 0.478,
    "color": [
     46,
     36,
     28
    ]
   },
   {
    "position": 0.692,
    "color": [
     73,
     53,
     44
    ]
   },
   {
    "position": 0.824,
    "color": [
     104,
     73,
     63
    ]
   },
   {
    "position": 1,
    "color": [
     140,
     90,
     81
    ]
   }
  ]
 },
 {
  "name": "reel 186",
  "stops": [
   {
    "position": 0,
    "color": [
     28,
     17,
     22
    ]
   },
   {
    "position": 0.568,
    "color": [
     72,
     10,
     19
    ]
   },
   {
    "position": 0.766,
    "color": [
     46,
     25,
     33
    ]
   },
   {
    "position": 0.897,
    "color": [
     100,
     64,
     71
    ]
   },
   {
    "position": 1,
    "color": [
     154,
     125,
     130
    ]
   }
  ]
 },
 {
  "name": "reel 187",
  "stops": [
   {
    "position": 0,
    "color": [
     55,
     52,
     45
    ]
   },
   {
    "position": 0.374,
    "color": [
     85,
     86,
     77
    ]
   },
   {
    "position": 0.611,
    "color": [
     105,
     112,
     100
    ]
   },
   {
    "position": 0.842,
    "color": [
     122,
     131,
     122
    ]
   },
   {
    "position": 1,
    "color": [
     146,
     159,
     151
    ]
   }
  ]
 },
 {
  "name": "reel 188",
  "stops": [
   {
    "position": 0,
    "color": [
     51,
     49,
     50
    ]
   },
   {
    "position": 0.503,
    "color": [
     109,
     105,
     95
    ]
   },
   {
    "position": 0.694,
    "color": [
     165,
     165,
     150
    ]
   },
   {
    "position": 1,
    "color": [
     210,
     213,
     201
    ]
   }
  ]
 },
 {
  "name": "reel 189",
  "stops": [
   {
    "position": 0,
    "color": [
     63,
     55,
     50
    ]
   },
   {
    "position": 0.448,
    "color": [
     88,
     75,
     71
    ]
   },
   {
    "position": 0.609,
    "color": [
     125,
     106,
     104
    ]
   },
   {
    "position": 0.701,
    "color": [
     167,
     143,
     141
    ]
   },
   {
    "position": 1,
    "color": [
     206,
     201,
     194
    ]
   }
  ]
 },
 {
  "name": "reel 190",
  "stops": [
   {
    "position": 0,
    "color": [
     38,
     41,
     40
    ]
   },
   {
    "position": 0.368,
    "color": [
     66,
     63,
     55
    ]
   },
   {
    "position": 0.561,
    "color": [
     92,
     93,
     80
    ]
   },
   {
    "position": 0.715,
    "color": [
     117,
     124,
     116
    ]
   },
   {
    "position": 1,
    "color": [
     144,
     158,
     167
    ]
   }
  ]
 },
 {
  "name": "reel 191",
  "stops": [
   {
    "position": 0,
    "color": [
     15,
     17,
     17
    ]
   },
   {
    "position": 0.284,
    "color": [
     26,
     35,
     31
    ]
   },
   {
    "position": 0.45,
    "color": [
     41,
     49,
     44
    ]
   },
   {
    "position": 0.668,
    "color": [
     67,
     81,
     71
    ]
   },
   {
    "position": 1,
    "color": [
     84,
     124,
     105
    ]
   }
  ]
 },
 {
  "name": "reel 192",
  "stops": [
   {
    "position": 0,
    "color": [
     45,
     47,
     50
    ]
   },
   {
    "position": 0.398,
    "color": [
     57,
     77,
     128
    ]
   },
   {
    "position": 0.596,
    "color": [
     100,
     100,
     103
    ]
   },
   {
    "position": 0.776,
    "color": [
     161,
     164,
     156
    ]
   },
   {
    "position": 1,
    "color": [
     206,
     210,
     200
    ]
   }
  ]
 },
 {
  "name": "reel 193",
  "stops": [
   {
    "position": 0,
    "color": [
     104,
     114,
     87
    ]
   },
   {
    "position": 0.234,
    "color": [
     191,
     168,
     168
    ]
   },
   {
    "position": 0.359,
    "color": [
     217,
     198,
     203
    ]
   },
   {
    "position": 0.469,
    "color": [
     238,
     226,
     230
    ]
   },
   {
    "position": 1,
    "color": [
     252,
     251,
     250
    ]
   }
  ]
 },
 {
  "name": "reel 194",
  "stops": [
   {
    "position": 0,
    "color": [
     29,
     30,
     34
    ]
   },
   {
    "position": 0.217,
    "color": [
     86,
     81,
     87
    ]
   },
   {
    "position": 0.322,
    "color": [
     140,
     120,
     133
    ]
   },
   {
    "position": 0.435,
    "color": [
     170,
     173,
     162
    ]
   },
   {
    "position": 1,
    "color": [
     193,
     190,
     197
    ]
   }
  ]
 },
 {
  "name": "reel 195",
  "stops": [
   {
    "position": 0,
    "color": [
     69,
     59,
     61
    ]
   },
   {
    "position": 0.428,
    "color": [
     134,
     132,
     125
    ]
   },
   {
    "position": 0.781,
    "color": [
     154,
     152,
     153
    ]
   },
   {
    "position": 1,
    "color": [
     192,
     189,
     197
    ]
   }
  ]
 },
 {
  "name": "reel 196",
  "stops": [
   {
    "position": 0,
    "color": [
     14,
     8,
     7
    ]
   },
   {
    "position": 0.353,
    "color": [
     68,
     61,
     49
    ]
   },
   {
    "position": 0.69,
    "color": [
     105,
     104,
     84
    ]
   },
   {
    "position": 1,
    "color": [
     176,
     173,
     154
    ]
   }
  ]
 },
 {
  "name": "reel 197",
  "stops": [
   {
    "position": 0,
    "color": [
     37,
     41,
     52
    ]
   },
   {
    "position": 0.41,
    "color": [
     82,
     82,
     82
    ]
   },
   {
    "position": 0.528,
    "color": [
     126,
     125,
     126
    ]
   },
   {
    "position": 1,
    "color": [
     213,
     211,
     200
    ]
   }
  ]
 },
 {
  "name": "reel 198",
  "stops": [
   {
    "position": 0,
    "color": [
     36,
     38,
     43
    ]
   },
   {
    "position": 0.337,
    "color": [
     52,
     61,
     67
    ]
   },
   {
    "position": 0.622,
    "color": [
     86,
     94,
     97
    ]
   },
   {
    "position": 0.814,
    "color": [
     137,
     145,
     151
    ]
   },
   {
    "position": 1,
    "color": [
     186,
     199,
     202
    ]
   }
  ]
 },
 {
  "name": "reel 199",
  "stops": [
   {
    "position": 0,
    "color": [
     59,
     50,
     42
    ]
   },
   {
    "position": 0.278,
    "color": [
     83,
     75,
     68
    ]
   },
   {
    "position": 0.59,
    "color": [
     99,
     91,
     88
    ]
   },
   {
    "position": 0.828,
    "color": [
     126,
     117,
     111
    ]
   },
   {
    "position": 1,
    "color": [
     161,
     152,
     143
    ]
   }
  ]
 },
 {
  "name": "reel 200",
  "stops": [
   {
    "position": 0,
    "color": [
     64,
     40,
     36
    ]
   },
   {
    "position": 0.198,
    "color": [
     108,
     98,
     94
    ]
   },
   {
    "position": 0.37,
    "color": [
     142,
     134,
     129
    ]
   },
   {
    "position": 1,
    "color": [
     175,
     166,
     162
    ]
   }
  ]
 },
 {
  "name": "reel 201",
  "stops": [
   {
    "position": 0,
    "color": [
     28,
     23,
     22
    ]
   },
   {
    "position": 0.262,
    "color": [
     67,
     58,
     56
    ]
   },
   {
    "position": 0.554,
    "color": [
     81,
     71,
     68
    ]
   },
   {
    "position": 0.81,
    "color": [
     105,
     97,
     88
    ]
   },
   {
    "position": 1,
    "color": [
     137,
     131,
     116
    ]
   }
  ]
 },
 {
  "name": "reel 202",
  "stops": [
   {
    "position": 0,
    "color": [
     34,
     26,
     26
    ]
   },
   {
    "position": 0.244,
    "color": [
     120,
     97,
     81
    ]
   },
   {
    "position": 0.414,
    "color": [
     172,
     162,
     156
    ]
   },
   {
    "position": 0.719,
    "color": [
     192,
     191,
     193
    ]
   },
   {
    "position": 1,
    "color": [
     221,
     221,
     222
    ]
   }
  ]
 },
 {
  "name": "reel 203",
  "stops": [
   {
    "position": 0,
    "color": [
     37,
     28,
     35
    ]
   },
   {
    "position": 0.458,
    "color": [
     77,
     43,
     52
    ]
   },
   {
    "position": 0.539,
    "color": [
     144,
     47,
     66
    ]
   },
   {
    "position": 0.592,
    "color": [
     148,
     141,
     141
    ]
   },
   {
    "position": 1,
    "color": [
     224,
     220,
     215
    ]
   }
  ]
 },
 {
  "name": "reel 204",
  "stops": [
   {
    "position": 0,
    "color": [
     36,
     38,
     40
    ]
   },
   {
    "position": 0.382,
    "color": [
     62,
     61,
     53
    ]
   },
   {
    "position": 0.609,
    "color": [
     87,
     89,
     76
    ]
   },
   {
    "position": 0.769,
    "color": [
     114,
     119,
     112
    ]
   },
   {
    "position": 1,
    "color": [
     139,
     150,
     158
    ]
   }
  ]
 },
 {
  "name": "reel 205",
  "stops": [
   {
    "position": 0,
    "color": [
     57,
     46,
     41
    ]
   },
   {
    "position": 0.257,
    "color": [
     82,
     75,
     75
    ]
   },
   {
    "position": 0.593,
    "color": [
     105,
     95,
     93
    ]
   },
   {
    "position": 0.847,
    "color": [
     145,
     134,
     129
    ]
   },
   {
    "position": 1,
    "color": [
     220,
     212,
     202
    ]
   }
  ]
 },
 {
  "name": "reel 206",
  "stops": [
   {
    "position": 0,
    "color": [
     55,
     53,
     44
    ]
   },
   {
    "position": 0.209,
    "color": [
     121,
     117,
     105
    ]
   },
   {
    "position": 0.422,
    "color": [
     154,
     151,
     138
    ]
   },
   {
    "position": 0.644,
    "color": [
     185,
     183,
     172
    ]
   },
   {
    "position": 1,
    "color": [
     211,
     210,
     200
    ]
   }
  ]
 },
 {
  "name": "reel 207",
  "stops": [
   {
    "position": 0,
    "color": [
     17,
     20,
     13
    ]
   },
   {
    "position": 0.346,
    "color": [
     111,
     88,
     76
    ]
   },
   {
    "position": 0.524,
    "color": [
     147,
     147,
     141
    ]
   },
   {
    "position": 0.712,
    "color": [
     177,
     183,
     184
    ]
   },
   {
    "position": 1,
    "color": [
     220,
     222,
     220
    ]
   }
  ]
 },
 {
  "name": "reel 208",
  "stops": [
   {
    "position": 0,
    "color": [
     39,
     42,
     42
    ]
   },
   {
    "position": 0.363,
    "color": [
     79,
     86,
     72
    ]
   },
   {
    "position": 0.504,
    "color": [
     141,
     127,
     128
    ]
   },
   {
    "position": 0.658,
    "color": [
     195,
     186,
     183
    ]
   },
   {
    "position": 1,
    "color": [
     213,
     203,
     200
    ]
   }
  ]
 },
 {
  "name": "reel 209",
  "stops": [
   {
    "position": 0,
    "color": [
     113,
     80,
     93
    ]
   },
   {
    "position": 0.236,
    "color": [
     161,
     156,
     158
    ]
   },
   {
    "position": 0.379,
    "color": [
     207,
     204,
     205
    ]
   },
   {
    "position": 0.645,
    "color": [
     224,
     223,
     224
    ]
   },
   {
    "position": 1,
    "color": [
     248,
     248,
     249
    ]
   }
  ]
 },
 {
  "name": "reel 210",
  "stops": [
   {
    "position": 0,
    "color": [
     57,
     57,
     50
    ]
   },
   {
    "position": 0.102,
    "color": [
     111,
     111,
     102
    ]
   },
   {
    "position": 0.202,
    "color": [
     153,
     153,
     143
    ]
   },
   {
    "position": 0.553,
    "color": [
     185,
     186,
     172
    ]
   },
   {
    "position": 1,
    "color": [
     202,
     203,
     191
    ]
   }
  ]
 },
 {
  "name": "reel 211",
  "stops": [
   {
    "position": 0,
    "color": [
     96,
     89,
     83
    ]
   },
   {
    "position": 0.215,
    "color": [
     126,
     119,
     113
    ]
   },
   {
    "position": 0.392,
    "color": [
     146,
     139,
     134
    ]
   },
   {
    "position": 0.673,
    "color": [
     161,
     153,
     149
    ]
   },
   {
    "position": 1,
    "color": [
     178,
     169,
     165
    ]
   }
  ]
 },
 {
  "name": "reel 212",
  "stops": [
   {
    "position": 0,
    "color": [
     26,
     33,
     47
    ]
   },
   {
    "position": 0.31,
    "color": [
     56,
     60,
     66
    ]
   },
   {
    "position": 0.47,
    "color": [
     97,
     98,
     96
    ]
   },
   {
    "position": 0.557,
    "color": [
     131,
     134,
     137
    ]
   },
   {
    "position": 1,
    "color": [
     183,
     181,
     172
    ]
   }
  ]
 },
 {
  "name": "reel 213",
  "stops": [
   {
    "position": 0,
    "color": [
     16,
     19,
     21
    ]
   },
   {
    "position": 0.168,
    "color": [
     68,
     70,
     78
    ]
   },
   {
    "position": 0.364,
    "color": [
     114,
     117,
     127
    ]
   },
   {
    "position": 0.643,
    "color": [
     150,
     153,
     165
    ]
   },
   {
    "position": 1,
    "color": [
     187,
     190,
     202
    ]
   }
  ]
 },
 {
  "name": "reel 214",
  "stops": [
   {
    "position": 0,
    "color": [
     110,
     72,
     75
    ]
   },
   {
    "position": 0.141,
    "color": [
     121,
     100,
     100
    ]
   },
   {
    "position": 0.249,
    "color": [
     149,
     138,
     136
    ]
   },
   {
    "position": 0.461,
    "color": [
     173,
     167,
     165
    ]
   },
   {
    "position": 1,
    "color": [
     213,
     210,
     212
    ]
   }
  ]
 },
 {
  "name": "reel 215",
  "stops": [
   {
    "position": 0,
    "color": [
     156,
     50,
     58
    ]
   },
   {
    "position": 0.096,
    "color": [
     176,
     164,
     157
    ]
   },
   {
    "position": 0.207,
    "color": [
     215,
     212,
     210
    ]
   },
   {
    "position": 0.425,
    "color": [
     241,
     241,
     241
    ]
   },
   {
    "position": 1,
    "color": [
     252,
     251,
     254
    ]
   }
  ]
 },
 {
  "name": "reel 216",
  "stops": [
   {
    "position": 0,
    "color": [
     56,
     77,
     66
    ]
   },
   {
    "position": 0.342,
    "color": [
     76,
     91,
     82
    ]
   },
   {
    "position": 0.537,
    "color": [
     108,
     119,
     111
    ]
   },
   {
    "position": 0.72,
    "color": [
     144,
     152,
     146
    ]
   },
   {
    "position": 1,
    "color": [
     189,
     194,
     188
    ]
   }
  ]
 },
 {
  "name": "reel 217",
  "stops": [
   {
    "position": 0,
    "color": [
     9,
     6,
     5
    ]
   },
   {
    "position": 0.297,
    "color": [
     22,
     19,
     20
    ]
   },
   {
    "position": 0.5,
    "color": [
     43,
     40,
     43
    ]
   },
   {
    "position": 0.748,
    "color": [
     77,
     70,
     70
    ]
   },
   {
    "position": 1,
    "color": [
     128,
     121,
     111
    ]
   }
  ]
 },
 {
  "name": "reel 218",
  "stops": [
   {
    "position": 0,
    "color": [
     24,
     24,
     28
    ]
   },
   {
    "position": 0.36,
    "color": [
     81,
     109,
     124
    ]
   },
   {
    "position": 0.473,
    "color": [
     124,
     156,
     170
    ]
   },
   {
    "position": 0.536,
    "color": [
     194,
     197,
     201
    ]
   },
   {
    "position": 1,
    "color": [
     225,
     225,
     226
    ]
   }
  ]
 },
 {
  "name": "reel 219",
  "stops": [
   {
    "position": 0,
    "color": [
     27,
     30,
     26
    ]
   },
   {
    "position": 0.29,
    "color": [
     54,
     58,
     54
    ]
   },
   {
    "position": 0.575,
    "color": [
     77,
     85,
     83
    ]
   },
   {
    "position": 0.829,
    "color": [
     127,
     129,
     118
    ]
   },
   {
    "position": 1,
    "color": [
     174,
     183,
     184
    ]
   }
  ]
 },
 {
  "name": "reel 220",
  "stops": [
   {
    "position": 0,
    "color": [
     110,
     82,
     91
    ]
   },
   {
    "position": 0.214,
    "color": [
     154,
     143,
     142
    ]
   },
   {
    "position": 0.365,
    "color": [
     187,
     185,
     188
    ]
   },
   {
    "position": 0.606,
    "color": [
     219,
     215,
     216
    ]
   },
   {
    "position": 1,
    "color": [
     247,
     247,
     248
    ]
   }
  ]
 },
 {
  "name": "reel 221",
  "stops": [
   {
    "position": 0,
    "color": [
     31,
     22,
     23
    ]
   },
   {
    "position": 0.235,
    "color": [
     54,
     44,
     43
    ]
   },
   {
    "position": 0.511,
    "color": [
     70,
     61,
     57
    ]
   },
   {
    "position": 0.809,
    "color": [
     88,
     78,
     71
    ]
   },
   {
    "position": 1,
    "color": [
     127,
     113,
     102
    ]
   }
  ]
 },
 {
  "name": "reel 222",
  "stops": [
   {
    "position": 0,
    "color": [
     71,
     61,
     44
    ]
   },
   {
    "position": 0.169,
    "color": [
     87,
     87,
     81
    ]
   },
   {
    "position": 0.572,
    "color": [
     100,
     102,
     100
    ]
   },
   {
    "position": 0.896,
    "color": [
     157,
     143,
     76
    ]
   },
   {
    "position": 1,
    "color": [
     165,
     164,
     157
    ]
   }
  ]
 },
 {
  "name": "reel 223",
  "stops": [
   {
    "position": 0,
    "color": [
     67,
     62,
     58
    ]
   },
   {
    "position": 0.38,
    "color": [
     94,
     90,
     84
    ]
   },
   {
    "position": 0.624,
    "color": [
     120,
     117,
     111
    ]
   },
   {
    "position": 0.792,
    "color": [
     147,
     144,
     145
    ]
   },
   {
    "position": 1,
    "color": [
     179,
     179,
     181
    ]
   }
  ]
 },
 {
  "name": "reel 224",
  "stops": [
   {
    "position": 0,
    "color": [
     13,
     7,
     7
    ]
   },
   {
    "position": 0.224,
    "color": [
     58,
     51,
     47
    ]
   },
   {
    "position": 0.483,
    "color": [
     75,
     66,
     61
    ]
   },
   {
    "position": 0.765,
    "color": [
     89,
     81,
     75
    ]
   },
   {
    "position": 1,
    "color": [
     117,
     107,
     98
    ]
   }
  ]
 },
 {
  "name": "reel 225",
  "stops": [
   {
    "position": 0,
    "color": [
     13,
     11,
     24
    ]
   },
   {
    "position": 0.584,
    "color": [
     15,
     17,
     33
    ]
   },
   {
    "position": 0.767,
    "color": [
     21,
     32,
     53
    ]
   },
   {
    "position": 0.904,
    "color": [
     41,
     67,
     95
    ]
   },
   {
    "position": 1,
    "color": [
     102,
     138,
     170
    ]
   }
  ]
 },
 {
  "name": "reel 226",
  "stops": [
   {
    "position": 0,
    "color": [
     63,
     70,
     67
    ]
   },
   {
    "position": 0.169,
    "color": [
     85,
     91,
     87
    ]
   },
   {
    "position": 0.414,
    "color": [
     105,
     111,
     106
    ]
   },
   {
    "position": 0.645,
    "color": [
     133,
     139,
     139
    ]
   },
   {
    "position": 1,
    "color": [
     163,
     168,
     170
    ]
   }
  ]
 },
 {
  "name": "reel 227",
  "stops": [
   {
    "position": 0,
    "color": [
     76,
     78,
     65
    ]
   },
   {
    "position": 0.264,
    "color": [
     118,
     115,
     111
    ]
   },
   {
    "position": 0.463,
    "color": [
     152,
     150,
     149
    ]
   },
   {
    "position": 0.564,
    "color": [
     200,
     198,
     197
    ]
   },
   {
    "position": 1,
    "color": [
     253,
     252,
     253
    ]
   }
  ]
 },
 {
  "name": "reel 228",
  "stops": [
   {
    "position": 0,
    "color": [
     24,
     31,
     15
    ]
   },
   {
    "position": 0.46,
    "color": [
     34,
     42,
     21
    ]
   },
   {
    "position": 0.705,
    "color": [
     51,
     57,
     32
    ]
   },
   {
    "position": 0.847,
    "color": [
     90,
     89,
     62
    ]
   },
   {
    "position": 1,
    "color": [
     140,
     127,
     93
    ]
   }
  ]
 },
 {
  "name": "reel 229",
  "stops": [
   {
    "position": 0,
    "color": [
     101,
     110,
     98
    ]
   },
   {
    "position": 0.259,
    "color": [
     125,
     132,
     127
    ]
   },
   {
    "position": 0.429,
    "color": [
     149,
     155,
     155
    ]
   },
   {
    "position": 0.681,
    "color": [
     170,
     174,
     176
    ]
   },
   {
    "position": 1,
    "color": [
     188,
     190,
     193
    ]
   }
  ]
 },
 {
  "name": "reel 230",
  "stops": [
   {
    "position": 0,
    "color": [
     90,
     80,
     71
    ]
   },
   {
    "position": 0.222,
    "color": [
     121,
     118,
     109
    ]
   },
   {
    "position": 0.426,
    "color": [
     139,
     135,
     138
    ]
   },
   {
    "position": 0.68,
    "color": [
     158,
     155,
     159
    ]
   },
   {
    "position": 1,
    "color": [
     179,
     175,
     180
    ]
   }
  ]
 },
 {
  "name": "reel 231",
  "stops": [
   {
    "position": 0,
    "color": [
     52,
     43,
     42
    ]
   },
   {
    "position": 0.121,
    "color": [
     83,
     71,
     68
    ]
   },
   {
    "position": 0.316,
    "color": [
     102,
     94,
     91
    ]
   },
   {
    "position": 0.562,
    "color": [
     121,
     116,
     116
    ]
   },
   {
    "position": 1,
    "color": [
     161,
     162,
     165
    ]
   }
  ]
 },
 {
  "name": "reel 232",
  "stops": [
   {
    "position": 0,
    "color": [
     18,
     17,
     18
    ]
   },
   {
    "position": 0.474,
    "color": [
     25,
     19,
     14
    ]
   },
   {
    "position": 0.639,
    "color": [
     46,
     38,
     33
    ]
   },
   {
    "position": 0.788,
    "color": [
     80,
     65,
     55
    ]
   },
   {
    "position": 1,
    "color": [
     117,
     106,
     93
    ]
   }
  ]
 },
 {
  "name": "reel 233",
  "stops": [
   {
    "position": 0,
    "color": [
     14,
     12,
     9
    ]
   },
   {
    "position": 0.377,
    "color": [
     50,
     45,
     40
    ]
   },
   {
    "position": 0.556,
    "color": [
     78,
     71,
     63
    ]
   },
   {
    "position": 0.777,
    "color": [
     103,
     95,
     86
    ]
   },
   {
    "position": 1,
    "color": [
     138,
     129,
     120
    ]
   }
  ]
 },
 {
  "name": "reel 234",
  "stops": [
   {
    "position": 0,
    "color": [
     53,
     49,
     45
    ]
   },
   {
    "position": 0.297,
    "color": [
     122,
     118,
     107
    ]
   },
   {
    "position": 0.467,
    "color": [
     176,
     172,
     162
    ]
   },
   {
    "position": 0.663,
    "color": [
     216,
     212,
     208
    ]
   },
   {
    "position": 1,
    "color": [
     242,
     241,
     238
    ]
   }
  ]
 },
 {
  "name": "reel 235",
  "stops": [
   {
    "position": 0,
    "color": [
     76,
     67,
     85
    ]
   },
   {
    "position": 0.14,
    "color": [
     143,
     130,
     136
    ]
   },
   {
    "position": 0.269,
    "color": [
     187,
     186,
     189
    ]
   },
   {
    "position": 0.6,
    "color": [
     223,
     220,
     222
    ]
   },
   {
    "position": 1,
    "color": [
     248,
     247,
     248
    ]
   }
  ]
 },
 {
  "name": "reel 236",
  "stops": [
   {
    "position": 0,
    "color": [
     27,
     30,
     32
    ]
   },
   {
    "position": 0.294,
    "color": [
     83,
     80,
     75
    ]
   },
   {
    "position": 0.532,
    "color": [
     126,
     127,
     124
    ]
   },
   {
    "position": 0.79,
    "color": [
     158,
     161,
     158
    ]
   },
   {
    "position": 1,
    "color": [
     203,
     202,
     195
    ]
   }
  ]
 },
 {
  "name": "reel 237",
  "stops": [
   {
    "position": 0,
    "color": [
     70,
     50,
     41
    ]
   },
   {
    "position": 0.308,
    "color": [
     121,
     104,
     99
    ]
   },
   {
    "position": 1,
    "color": [
     254,
     253,
     253
    ]
   }
  ]
 },
 {
  "name": "reel 238",
  "stops": [
   {
    "position": 0,
    "color": [
     21,
     15,
     15
    ]
   },
   {
    "position": 0.4,
    "color": [
     72,
     66,
     68
    ]
   },
   {
    "position": 0.676,
    "color": [
     121,
     114,
     114
    ]
   },
   {
    "position": 0.794,
    "color": [
     182,
     176,
     177
    ]
   },
   {
    "position": 1,
    "color": [
     225,
     221,
     222
    ]
   }
  ]
 },
 {
  "name": "reel 239",
  "stops": [
   {
    "position": 0,
    "color": [
     66,
     63,
     70
    ]
   },
   {
    "position": 0.068,
    "color": [
     122,
     119,
     126
    ]
   },
   {
    "position": 0.254,
    "color": [
     174,
     171,
     178
    ]
   },
   {
    "position": 0.55,
    "color": [
     189,
     186,
     193
    ]
   },
   {
    "position": 1,
    "color": [
     202,
     199,
     206
    ]
   }
  ]
 },
 {
  "name": "reel 240",
  "stops": [
   {
    "position": 0,
    "color": [
     15,
     17,
     18
    ]
   },
   {
    "position": 0.628,
    "color": [
     22,
     24,
     23
    ]
   },
   {
    "position": 0.792,
    "color": [
     38,
     39,
     38
    ]
   },
   {
    "position": 0.864,
    "color": [
     82,
     59,
     47
    ]
   },
   {
    "position": 1,
    "color": [
     105,
     87,
     68
    ]
   }
  ]
 },
 {
  "name": "reel 241",
  "stops": [
   {
    "position": 0,
    "color": [
     13,
     26,
     43
    ]
   },
   {
    "position": 0.373,
    "color": [
     34,
     36,
     39
    ]
   },
   {
    "position": 0.696,
    "color": [
     55,
     62,
     68
    ]
   },
   {
    "position": 0.878,
    "color": [
     108,
     110,
     113
    ]
   },
   {
    "position": 1,
    "color": [
     176,
     181,
     189
    ]
   }
  ]
 },
 {
  "name": "reel 242",
  "stops": [
   {
    "position": 0,
    "color": [
     1,
     1,
     1
    ]
   },
   {
    "position": 0.66,
    "color": [
     12,
     12,
     10
    ]
   },
   {
    "position": 0.774,
    "color": [
     32,
     28,
     25
    ]
   },
   {
    "position": 0.9,
    "color": [
     57,
     52,
     48
    ]
   },
   {
    "position": 1,
    "color": [
     128,
     91,
     70
    ]
   }
  ]
 },
 {
  "name": "reel 243",
  "stops": [
   {
    "position": 0,
    "color": [
     39,
     49,
     40
    ]
   },
   {
    "position": 0.133,
    "color": [
     80,
     86,
     79
    ]
   },
   {
    "position": 0.302,
    "color": [
     114,
     117,
     116
    ]
   },
   {
    "position": 0.507,
    "color": [
     157,
     158,
     157
    ]
   },
   {
    "position": 1,
    "color": [
     203,
     204,
     204
    ]
   }
  ]
 },
 {
  "name": "reel 244",
  "stops": [
   {
    "position": 0,
    "color": [
     17,
     17,
     22
    ]
   },
   {
    "position": 0.432,
    "color": [
     52,
     52,
     59
    ]
   },
   {
    "position": 0.574,
    "color": [
     83,
     83,
     91
    ]
   },
   {
    "position": 0.79,
    "color": [
     106,
     108,
     117
    ]
   },
   {
    "position": 1,
    "color": [
     165,
     166,
     171
    ]
   }
  ]
 },
 {
  "name": "reel 245",
  "stops": [
   {
    "position": 0,
    "color": [
     53,
     55,
     57
    ]
   },
   {
    "position": 0.256,
    "color": [
     89,
     90,
     93
    ]
   },
   {
    "position": 0.432,
    "color": [
     126,
     127,
     131
    ]
   },
   {
    "position": 0.581,
    "color": [
     151,
     152,
     156
    ]
   },
   {
    "position": 1,
    "color": [
     173,
     173,
     177
    ]
   }
  ]
 },
 {
  "name": "reel 246",
  "stops": [
   {
    "position": 0,
    "color": [
     34,
     27,
     36
    ]
   },
   {
    "position": 0.281,
    "color": [
     81,
     73,
     82
    ]
   },
   {
    "position": 0.48,
    "color": [
     144,
     140,
     143
    ]
   },
   {
    "position": 0.698,
    "color": [
     195,
     190,
     195
    ]
   },
   {
    "position": 1,
    "color": [
     238,
     235,
     239
    ]
   }
  ]
 },
 {
  "name": "reel 247",
  "stops": [
   {
    "position": 0,
    "color": [
     15,
     21,
     36
    ]
   },
   {
    "position": 0.183,
    "color": [
     26,
     38,
     62
    ]
   },
   {
    "position": 0.478,
    "color": [
     39,
     39,
     40
    ]
   },
   {
    "position": 0.806,
    "color": [
     85,
     90,
     100
    ]
   },
   {
    "position": 1,
    "color": [
     170,
     170,
     171
    ]
   }
  ]
 },
 {
  "name": "reel 248",
  "stops": [
   {
    "position": 0,
    "color": [
     4,
     1,
     6
    ]
   },
   {
    "position": 0.78,
    "color": [
     38,
     33,
     33
    ]
   },
   {
    "position": 0.862,
    "color": [
     73,
     64,
     57
    ]
   },
   {
    "position": 1,
    "color": [
     121,
     110,
     97
    ]
   }
  ]
 },
 {
  "name": "reel 249",
  "stops": [
   {
    "position": 0,
    "color": [
     47,
     47,
     43
    ]
   },
   {
    "position": 0.396,
    "color": [
     73,
     74,
     70
    ]
   },
   {
    "position": 0.564,
    "color": [
     90,
     94,
     90
    ]
   },
   {
    "position": 0.728,
    "color": [
     108,
     111,
     105
    ]
   },
   {
    "position": 1,
    "color": [
     123,
     129,
     124
    ]
   }
  ]
 },
 {
  "name": "reel 250",
  "stops": [
   {
    "position": 0,
    "color": [
     37,
     35,
     39
    ]
   },
   {
    "position": 0.211,
    "color": [
     84,
     82,
     86
    ]
   },
   {
    "position": 0.433,
    "color": [
     126,
     123,
     129
    ]
   },
   {
    "position": 0.665,
    "color": [
     163,
     160,
     166
    ]
   },
   {
    "position": 1,
    "color": [
     210,
     207,
     213
    ]
   }
  ]
 },
 {
  "name": "reel 251",
  "stops": [
   {
    "position": 0,
    "color": [
     45,
     41,
     38
    ]
   },
   {
    "position": 0.107,
    "color": [
     124,
     120,
     119
    ]
   },
   {
    "position": 0.251,
    "color": [
     177,
     174,
     173
    ]
   },
   {
    "position": 0.56,
    "color": [
     194,
     191,
     191
    ]
   },
   {
    "position": 1,
    "color": [
     226,
     223,
     225
    ]
   }
  ]
 },
 {
  "name": "reel 252",
  "stops": [
   {
    "position": 0,
    "color": [
     28,
     24,
     24
    ]
   },
   {
    "position": 0.454,
    "color": [
     113,
     111,
     114
    ]
   },
   {
    "position": 0.621,
    "color": [
     149,
     146,
     151
    ]
   },
   {
    "position": 0.77,
    "color": [
     185,
     180,
     184
    ]
   },
   {
    "position": 1,
    "color": [
     231,
     226,
     230
    ]
   }
  ]
 },
 {
  "name": "reel 253",
  "stops": [
   {
    "position": 0,
    "color": [
     31,
     32,
     29
    ]
   },
   {
    "position": 0.219,
    "color": [
     140,
     137,
     133
    ]
   },
   {
    "position": 0.39,
    "color": [
     173,
     170,
     165
    ]
   },
   {
    "position": 0.487,
    "color": [
     213,
     213,
     210
    ]
   },
   {
    "position": 1,
    "color": [
     241,
     242,
     240
    ]
   }
  ]
 },
 {
  "name": "reel 254",
  "stops": [
   {
    "position": 0,
    "color": [
     6,
     3,
     6
    ]
   },
   {
    "position": 0.505,
    "color": [
     75,
     71,
     78
    ]
   },
   {
    "position": 0.641,
    "color": [
     117,
     113,
     120
    ]
   },
   {
    "position": 0.827,
    "color": [
     151,
     148,
     155
    ]
   },
   {
    "position": 1,
    "color": [
     198,
     194,
     201
    ]
   }
  ]
 },
 {
  "name": "reel 255",
  "stops": [
   {
    "position": 0,
    "color": [
     24,
     18,
     25
    ]
   },
   {
    "position": 0.557,
    "color": [
     70,
     62,
     69
    ]
   },
   {
    "position": 0.695,
    "color": [
     118,
     112,
     118
    ]
   },
   {
    "position": 1,
    "color": [
     236,
     231,
     237
    ]
   }
  ]
 },
 {
  "name": "reel 256",
  "stops": [
   {
    "position": 0,
    "color": [
     50,
     44,
     45
    ]
   },
   {
    "position": 0.18,
    "color": [
     226,
     225,
     229
    ]
   },
   {
    "position": 0.277,
    "color": [
     241,
     241,
     245
    ]
   },
   {
    "position": 1,
    "color": [
     252,
     253,
     255
    ]
   }
  ]
 },
 {
  "name": "reel 257",
  "stops": [
   {
    "position": 0,
    "color": [
     45,
     43,
     48
    ]
   },
   {
    "position": 0.248,
    "color": [
     91,
     90,
     94
    ]
   },
   {
    "position": 0.467,
    "color": [
     138,
     136,
     140
    ]
   },
   {
    "position": 0.69,
    "color": [
     188,
     187,
     190
    ]
   },
   {
    "position": 1,
    "color": [
     219,
     217,
     220
    ]
   }
  ]
 },
 {
  "name": "reel 258",
  "stops": [
   {
    "position": 0,
    "color": [
     90,
     88,
     90
    ]
   },
   {
    "position": 0.122,
    "color": [
     162,
     160,
     162
    ]
   },
   {
    "position": 0.198,
    "color": [
     210,
     209,
     211
    ]
   },
   {
    "position": 0.304,
    "color": [
     238,
     237,
     239
    ]
   },
   {
    "position": 1,
    "color": [
     253,
     251,
     253
    ]
   }
  ]
 },
 {
  "name": "reel 259",
  "stops": [
   {
    "position": 0,
    "color": [
     36,
     35,
     39
    ]
   },
   {
    "position": 0.246,
    "color": [
     89,
     88,
     92
    ]
   },
   {
    "position": 0.475,
    "color": [
     133,
     132,
     135
    ]
   },
   {
    "position": 0.689,
    "color": [
     181,
     181,
     183
    ]
   },
   {
    "position": 1,
    "color": [
     221,
     221,
     222
    ]
   }
  ]
 },
 {
  "name": "reel 260",
  "stops": [
   {
    "position": 0,
    "color": [
     20,
     13,
     8
    ]
   },
   {
    "position": 0.442,
    "color": [
     19,
     13,
     14
    ]
   },
   {
    "position": 0.726,
    "color": [
     32,
     20,
     21
    ]
   },
   {
    "position": 0.883,
    "color": [
     56,
     37,
     43
    ]
   },
   {
    "position": 1,
    "color": [
     103,
     78,
     86
    ]
   }
  ]
 },
 {
  "name": "reel 261",
  "stops": [
   {
    "position": 0,
    "color": [
     34,
     32,
     36
    ]
   },
   {
    "position": 0.191,
    "color": [
     78,
     76,
     80
    ]
   },
   {
    "position": 0.38,
    "color": [
     117,
     115,
     119
    ]
   },
   {
    "position": 0.622,
    "color": [
     156,
     155,
     158
    ]
   },
   {
    "position": 1,
    "color": [
     210,
     208,
     212
    ]
   }
  ]
 },
 {
  "name": "reel 262",
  "stops": [
   {
    "position": 0,
    "color": [
     29,
     29,
     30
    ]
   },
   {
    "position": 0.175,
    "color": [
     129,
     128,
     128
    ]
   },
   {
    "position": 0.412,
    "color": [
     157,
     156,
     156
    ]
   },
   {
    "position": 1,
    "color": [
     171,
     170,
     173
    ]
   }
  ]
 },
 {
  "name": "reel 263",
  "stops": [
   {
    "position": 0,
    "color": [
     138,
     136,
     137
    ]
   },
   {
    "position": 0.271,
    "color": [
     152,
     150,
     152
    ]
   },
   {
    "position": 0.482,
    "color": [
     166,
     164,
     166
    ]
   },
   {
    "position": 0.718,
    "color": [
     177,
     176,
     178
    ]
   },
   {
    "position": 1,
    "color": [
     193,
     192,
     194
    ]
   }
  ]
 },
 {
  "name": "reel 264",
  "stops": [
   {
    "position": 0,
    "color": [
     2,
     2,
     2
    ]
   },
   {
    "position": 0.502,
    "color": [
     13,
     13,
     11
    ]
   },
   {
    "position": 0.74,
    "color": [
     29,
     28,
     25
    ]
   },
   {
    "position": 0.897,
    "color": [
     62,
     59,
     48
    ]
   },
   {
    "position": 1,
    "color": [
     111,
     109,
     106
    ]
   }
  ]
 },
 {
  "name": "reel 265",
  "stops": [
   {
    "position": 0,
    "color": [
     143,
     148,
     148
    ]
   },
   {
    "position": 0.116,
    "color": [
     198,
     200,
     201
    ]
   },
   {
    "position": 0.26,
    "color": [
     226,
     227,
     228
    ]
   },
   {
    "position": 1,
    "color": [
     236,
     236,
     237
    ]
   }
  ]
 },
 {
  "name": "reel 266",
  "stops": [
   {
    "position": 0,
    "color": [
     31,
     31,
     31
    ]
   },
   {
    "position": 0.264,
    "color": [
     104,
     106,
     106
    ]
   },
   {
    "position": 0.422,
    "color": [
     177,
     178,
     178
    ]
   },
   {
    "position": 0.554,
    "color": [
     221,
     221,
     220
    ]
   },
   {
    "position": 1,
    "color": [
     238,
     239,
     238
    ]
   }
  ]
 },
 {
  "name": "reel 267",
  "stops": [
   {
    "position": 0,
    "color": [
     1,
     1,
     2
    ]
   },
   {
    "position": 0.518,
    "color": [
     19,
     18,
     15
    ]
   },
   {
    "position": 0.591,
    "color": [
     65,
     64,
     60
    ]
   },
   {
    "position": 0.664,
    "color": [
     115,
     114,
     108
    ]
   },
   {
    "position": 1,
    "color": [
     176,
     176,
     173
    ]
   }
  ]
 },
 {
  "name": "reel 268",
  "stops": [
   {
    "position": 0,
    "color": [
     21,
     21,
     25
    ]
   },
   {
    "position": 0.541,
    "color": [
     58,
     57,
     62
    ]
   },
   {
    "position": 0.754,
    "color": [
     94,
     93,
     97
    ]
   },
   {
    "position": 0.9,
    "color": [
     125,
     124,
     128
    ]
   },
   {
    "position": 1,
    "color": [
     160,
     159,
     162
    ]
   }
  ]
 },
 {
  "name": "reel 269",
  "stops": [
   {
    "position": 0,
    "color": [
     47,
     46,
     48
    ]
   },
   {
    "position": 0.271,
    "color": [
     100,
     98,
     101
    ]
   },
   {
    "position": 0.506,
    "color": [
     142,
     141,
     143
    ]
   },
   {
    "position": 0.742,
    "color": [
     183,
     182,
     184
    ]
   },
   {
    "position": 1,
    "color": [
     218,
     217,
     219
    ]
   }
  ]
 },
 {
  "name": "reel 270",
  "stops": [
   {
    "position": 0,
    "color": [
     31,
     31,
     34
    ]
   },
   {
    "position": 0.194,
    "color": [
     65,
     65,
     68
    ]
   },
   {
    "position": 0.375,
    "color": [
     98,
     98,
     100
    ]
   },
   {
    "position": 0.575,
    "color": [
     142,
     142,
     144
    ]
   },
   {
    "position": 1,
    "color": [
     207,
     207,
     208
    ]
   }
  ]
 },
 {
  "name": "reel 271",
  "stops": [
   {
    "position": 0,
    "color": [
     4,
     3,
     8
    ]
   },
   {
    "position": 0.482,
    "color": [
     11,
     9,
     15
    ]
   },
   {
    "position": 0.859,
    "color": [
     39,
     38,
     42
    ]
   },
   {
    "position": 1,
    "color": [
     87,
     86,
     91
    ]
   }
  ]
 }
];
