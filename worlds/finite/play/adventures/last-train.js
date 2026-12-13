const lastTrain = {
  "type": "finite.adventure",
  "version": 1,
  "id": "last-train",
  "title": "The Last Train to Nowhere",
  "author": "GreenKappa Labs",
  "duration": 120,
  "reserve": 10,
  "premise": "A midnight railway has erased the passengers' destinations to sustain itself. Before the final junction closes, decide what future to accept, restore, invent or refuse — and whose wishes will be honored.",
  "beats": [
    {
      "id": "train-opening",
      "title": "Departure",
      "kind": "opening",
      "minutes": 15,
      "scenes": [
        {
          "id": "platform",
          "title": "The impossible platform",
          "minutes": 15,
          "location": "Station zero",
          "purpose": "Establish the vanished destinations and stakes.",
          "readAloud": "The station clock has thirteen hands. Each points at midnight. A brass locomotive draws in without a destination board. Your ticket is warm, its destination a clean white rectangle. A conductor lowers the step. 'The final junction is the last place we can change course. You're welcome aboard.'",
          "encounters": [
            {
              "id": "board",
              "title": "Board the last train",
              "kind": "Social",
              "minutes": 10,
              "required": true,
              "situation": "Station Zero offers shelter. Ione offers passage to the final junction, with a safe default route and an emergency siding. Original destinations cannot be reached through ordinary travel. One fictional hour remains until the final signal. Ask what each character hoped to reach and whether they board; do not invent their memories.",
              "approaches": [
                "Question Ione about passage and the final junction.",
                "Inspect the blank timetable and tickets: reveal missing destinations without a roll.",
                "Help Mira or ask a passenger what they want.",
                "Decline passage or negotiate another framing."
              ],
              "resolution": "Record actual consent or refusal. If someone stays, offer a consenting passenger role, an agreed parallel approach, or conclude their character's arc at the station. If everyone declines the premise, resolve that honestly and record a deviation, not false boarding.",
              "outcomes": [
                {
                  "label": "Boarded",
                  "effect": "The party knows the deadline and the conductor's offer."
                },
                {
                  "label": "Passage declined",
                  "effect": "Record who remains, their safety, and any agreed alternative or end of their journey."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 4,
                  "procedure": "State the lost destinations and final signal; offer passage or refusal; invite one personal stake per player and establish actual choice."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 10,
                  "procedure": "Describe Station Zero, state vanished destinations and the final junction, let each player name a desired destination or pass, introduce Mira, answer questions, establish passage and offer the five optional locations."
                }
              ]
            }
          ],
          "production": {
            "npcs": [
              {
                "name": "Ione Vale",
                "role": "Conductor on duty",
                "motivation": "Find a safe destination; avoid responsibility for an earlier loss.",
                "secret": "She signed a manifest surrendering Mara's brother's destination. She can authorize an unlisted route by accepting responsibility; she cannot restore a name she does not know."
              },
              {
                "name": "Mira Fen",
                "role": "Passenger",
                "motivation": "Find the house where she left a lamp burning.",
                "secret": "Her ticket contains Bellweather. She shares it if asked; she does not want promises the party cannot keep."
              }
            ],
            "handouts": [
              {
                "title": "One-way ticket",
                "text": "STATION ZERO — SINGLE JOURNEY\nPassenger: __________________\nDestination: __________________\nValid until the final signal."
              },
              {
                "title": "Station timetable",
                "text": "STATION ZERO → FINAL JUNCTION\nCarriage of Names • Engine • Dining Car • Luggage • Observation\nAt the final junction, change of route permitted. Emergency siding available.\nOriginal destinations: withdrawn."
              }
            ]
          }
        }
      ]
    },
    {
      "id": "train-development",
      "title": "Between stations",
      "kind": "elastic",
      "minutes": 45,
      "scenes": [
        {
          "id": "carriage",
          "title": "The carriage of names",
          "minutes": 10,
          "location": "Passenger carriage",
          "purpose": "Discover where the passengers came from.",
          "readAloud": "The carriage smells of ink and rain. Tickets change lettering whenever you look away. An inspector guards a brass-bound ledger. 'Names aren't luggage,' he says. 'You can't simply take them.'",
          "encounters": [
            {
              "id": "tickets",
              "title": "Recover the lost names",
              "kind": "Investigation",
              "minutes": 8,
              "required": false,
              "situation": "Orrin retains a usable destination index but fears misuse. Mira can volunteer her own fragment. A credible privacy safeguard, authorized copy or careful alternative can earn a named destination. Essential information is free on reasonable engagement; only obtaining the usable record requires uncertainty.",
              "approaches": [
                "Ask Mira to share her fragment.",
                "Offer a privacy agreement and request authorized copies.",
                "Compare tickets with the ledger; attempt a credible alternative.",
                "Continue without a full record."
              ],
              "resolution": "State stakes: full usable copy, partial record with an agreed limitation, or no record. Resolve once. Failure never erases known facts. Record actual places and privacy obligations. A full record enables restoration, not compulsory travel.",
              "outcomes": [
                {
                  "label": "Names recovered",
                  "effect": "A named destination can be restored."
                },
                {
                  "label": "Partial record",
                  "effect": "Some passengers can identify a destination."
                },
                {
                  "label": "No record",
                  "effect": "No restoration advantage."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 4,
                  "procedure": "Give the essential fact, offer Mira's fragment if asked, resolve one approach to obtain a usable record."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 8,
                  "procedure": "Hear Orrin's concern, let a passenger volunteer a fragment, inspect the index and negotiate access. Resolve one uncertainty if needed; record names and restrictions."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 10,
                  "procedure": "Explore a passenger's attachment and a second record. Offer a meaningful privacy compromise without extra rolls to fill time."
                }
              ]
            }
          ],
          "production": {
            "map": "assets/scenes/carriage-map.svg",
            "npcs": [
              {
                "name": "Orrin Sable",
                "role": "Ticket inspector",
                "motivation": "Protect passengers' names from being sold or misused.",
                "secret": "The ledger preserves Bellweather, Glass Harbor and the Orchard of Lamps. Substitute player-defined places by consent. He will give authorized copies if privacy is protected."
              },
              {
                "name": "Mira Fen",
                "role": "Passenger",
                "motivation": "Find the house where she left a lamp burning.",
                "secret": "Her ticket contains Bellweather. She shares it if asked; she does not want promises the party cannot keep."
              }
            ],
            "handouts": [
              {
                "title": "Ticket ledger extract",
                "text": "AUTHORIZED EXTRACT — protect private records.\nBellweather — lamp in an east window.\nGlass Harbor — tide bell.\nOrchard of Lamps — last lantern at dusk.\nA complete usable record enables a named restoration route. Confirm names with affected passengers."
              }
            ]
          }
        },
        {
          "id": "engine",
          "title": "The engine of endings",
          "minutes": 12,
          "location": "Engine compartment",
          "purpose": "Discover why the train cannot stop.",
          "readAloud": "Folded maps burn in the furnace without flame. Their names rise as silver smoke. The driver grips a lever marked RETURN. 'If I let go here, we won't reach the points.'",
          "encounters": [
            {
              "id": "driver",
              "title": "Negotiate with the driver",
              "kind": "Negotiation",
              "minutes": 10,
              "required": false,
              "situation": "Bess explains the engine's cost. Disengaging between stations strands the train; disengaging at the final junction after setting the points is safe. Assistance requires a credible passenger-safety plan. Inspection freely reveals the essential fact.",
              "approaches": [
                "Ask Bess to explain the furnace and points.",
                "Offer a safe plan and negotiate assistance.",
                "Propose a credible alternative fuel or route.",
                "Decline her terms and retain the baseline siding."
              ],
              "resolution": "Determine whether Bess assists, offers terms or refuses. Record the actual commitment. Assistance enables a controlled diversion, not guaranteed success or a named destination.",
              "outcomes": [
                {
                  "label": "Driver assists",
                  "effect": "A controlled diversion becomes possible."
                },
                {
                  "label": "Conditional assistance",
                  "effect": "Record the driver's terms."
                },
                {
                  "label": "Driver refuses",
                  "effect": "The train follows its existing course unless stopped another way."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 5,
                  "procedure": "Explain cost and safety constraint; resolve one offer."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 10,
                  "procedure": "Inspect the controls, establish safety stakes, hear one plan and resolve cooperation if uncertain. Record exact terms."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 12,
                  "procedure": "Explore conflicting loyalties or a technical safeguard; agree a meaningful compromise and preserve its conditions."
                }
              ]
            }
          ],
          "production": {
            "npcs": [
              {
                "name": "Bess Rook",
                "role": "Engine driver",
                "motivation": "Keep passengers and crew safe.",
                "secret": "The furnace consumes the possibility of returning to discarded places, not people. Disengaging at the junction is safe after the points are set. She will help if offered a credible safety plan."
              }
            ],
            "handouts": [
              {
                "title": "Engine maintenance notice",
                "text": "FURNACE FEED: discarded destinations.\nRETURN lever: remain engaged between stations.\nAt final junction: disengage after points are set to a viable route or emergency siding.\nNever promise restoration without a usable record."
              }
            ]
          }
        },
        {
          "id": "dining",
          "title": "Dining car",
          "minutes": 8,
          "location": "Dining car",
          "purpose": "Establish shared interests.",
          "readAloud": "Plates bear names instead of food. A woman in an apron sets down an empty chair. 'Some want to go home. Some of us are tired of home. Who gets to decide?'",
          "encounters": [
            {
              "id": "coalition",
              "title": "Build a passenger coalition",
              "kind": "Social",
              "minutes": 6,
              "required": false,
              "situation": "Tamsin wants a new future; Mira wants her home. Both fear being carried somewhere unwillingly. Their preferences establish the right to refuse. A coalition requires actual consent and can organize practical support.",
              "approaches": [
                "Hear opposing wishes.",
                "Offer a plan with a safe option for dissenters.",
                "Ask Tamsin to organize willing passengers.",
                "Allow disagreement to remain."
              ],
              "resolution": "Record promises and dissent. A feasible fair proposal can earn a coalition; partial success retains differences. No roll or majority decision overrides player consent.",
              "outcomes": [
                {
                  "label": "Coalition formed",
                  "effect": "Passengers agree to negotiate collectively."
                },
                {
                  "label": "Divided passengers",
                  "effect": "Different preferences remain visible."
                },
                {
                  "label": "Coalition rejected",
                  "effect": "No collective mandate earned."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 3,
                  "procedure": "Present two competing preferences; ask for one proposal."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 6,
                  "procedure": "Hear both passengers, invite a proposal, resolve uncertain cooperation once and establish options for dissenters."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 8,
                  "procedure": "Invite one willing character's fictional memory and explore one compromise; demand neither disclosure nor unanimity."
                }
              ]
            }
          ],
          "production": {
            "npcs": [
              {
                "name": "Tamsin Reed",
                "role": "Dining steward",
                "motivation": "Give vulnerable passengers a voice.",
                "secret": "She wants a new future rather than her old obligations. She can organize consenting passengers, not dissenters."
              },
              {
                "name": "Mira Fen",
                "role": "Passenger",
                "motivation": "Find the house where she left a lamp burning.",
                "secret": "Her ticket contains Bellweather. She shares it if asked; she does not want promises the party cannot keep."
              }
            ],
            "handouts": [
              {
                "title": "Passenger agreement",
                "text": "We, the willing passengers, propose: __________________\nWe promise: __________________\nThose who decline may: __________________\nConsent is individual."
              }
            ]
          }
        },
        {
          "id": "luggage",
          "title": "Luggage compartment",
          "minutes": 7,
          "location": "Luggage compartment",
          "purpose": "Reveal the link between memories and destinations.",
          "readAloud": "Suitcases fill racks higher than the ceiling allows. One bears familiar handwriting — if you want it to. A case stamped LOST PROPERTY contains the sound of a distant station bell.",
          "encounters": [
            {
              "id": "luggage-choice",
              "title": "Open the impossible luggage",
              "kind": "Investigation",
              "minutes": 5,
              "required": false,
              "situation": "Nell safeguards the cases. A public case holds a station fragment; a personal case may hold a fictional memento only with player consent. The fragment supports a proposed route but is not a full record. Privacy is a valid result.",
              "approaches": [
                "Inspect the public case.",
                "Ask permission to examine a personal case.",
                "Invent a fictional object or leave it closed.",
                "Find another information source."
              ],
              "resolution": "Resolve actual access or recovery. Privacy needs no roll. Record what a recovered fragment establishes and its limits. Never require real disclosure or memory sacrifice.",
              "outcomes": [
                {
                  "label": "Record recovered",
                  "effect": "Original destination fragment recovered."
                },
                {
                  "label": "Memory protected",
                  "effect": "Privacy respected; no record claimed."
                },
                {
                  "label": "Record lost",
                  "effect": "No usable record obtained."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 3,
                  "procedure": "Offer the public case and a privacy choice; resolve one uncertain recovery."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 5,
                  "procedure": "Inspect up to two cases with permission. Establish what is shared and record usable fragments."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 7,
                  "procedure": "Explore a willing character's relationship to an object and how it informs a future route."
                }
              ]
            }
          ],
          "production": {
            "npcs": [
              {
                "name": "Nell Ash",
                "role": "Luggage porter",
                "motivation": "Protect property and privacy.",
                "secret": "A public lost-property case contains a station fragment. Personal cases belong to a character only with player consent."
              }
            ],
            "handouts": [
              {
                "title": "Lost-property claim",
                "text": "ITEM: a brass bell from an unnamed station.\nA fragment of a route survives in its sound.\nClaimant (optional): __________________\nReturn or keep private: __________________"
              }
            ]
          }
        },
        {
          "id": "observation",
          "title": "Observation carriage",
          "minutes": 8,
          "location": "Observation carriage",
          "purpose": "Expose the costs of the junction.",
          "readAloud": "Vanished streets drift beyond the glass as reflections with no city behind them. Ione watches the signal. 'A route can be signed into existence. But someone must sign their real name.'",
          "encounters": [
            {
              "id": "conductor-choice",
              "title": "Ask about the final signal",
              "kind": "Negotiation",
              "minutes": 6,
              "required": false,
              "situation": "Ione can authorize a specified new route if she accepts responsibility and passengers consent. She fears admitting her role in an earlier loss. She must explain baseline choices regardless of trust; extra authorization is earned.",
              "approaches": [
                "Ask about the final signal; obtain baseline stakes freely.",
                "Invite Ione to explain her responsibility.",
                "Offer to share responsibility for a specific route.",
                "Refuse conditional terms or propose another solution."
              ],
              "resolution": "Resolve whether Ione signs, offers conditions or withholds support. Record actual terms. Do not require Mara or another character to confess or forgive.",
              "outcomes": [
                {
                  "label": "Conductor trusts party",
                  "effect": "A further route is offered."
                },
                {
                  "label": "Terms offered",
                  "effect": "Record the conditional route and price."
                },
                {
                  "label": "Trust withheld",
                  "effect": "No additional advantage."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 3,
                  "procedure": "Explain signal and baseline choices; hear one commitment."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 6,
                  "procedure": "Explain route signature, hear Ione's fears, negotiate one offer and record the response."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 8,
                  "procedure": "Explore responsibility with a willing character and a specific new destination; honor consent."
                }
              ]
            }
          ],
          "production": {
            "npcs": [
              {
                "name": "Ione Vale",
                "role": "Conductor on duty",
                "motivation": "Find a safe destination; avoid responsibility for an earlier loss.",
                "secret": "She signed a manifest surrendering Mara's brother's destination. She can authorize an unlisted route by accepting responsibility; she cannot restore a name she does not know."
              }
            ],
            "handouts": [
              {
                "title": "Unsigned route authorization",
                "text": "NEW DESTINATION: __________________\nReason: __________________\nAuthorizing conductor: __________________\nPassengers choosing this route: __________________\nNo signature is valid under coercion."
              }
            ]
          }
        }
      ]
    },
    {
      "id": "train-finale",
      "title": "The final junction",
      "kind": "finale",
      "minutes": 35,
      "scenes": [
        {
          "id": "junction",
          "title": "The switchyard at the edge",
          "minutes": 35,
          "location": "Final junction",
          "purpose": "Decide what will happen to the passengers.",
          "readAloud": "The train slows beside a platform suspended in darkness. Three signals shine: amber toward a city without a name, white toward an empty siding, blue toward rails not yet laid. The points wait. For the first time, the railway is asking rather than telling you where to go.",
          "encounters": [
            {
              "id": "switch",
              "title": "Choose the final route",
              "kind": "Climax",
              "minutes": 30,
              "required": true,
              "situation": "Two unconditional safe choices: amber, an unnamed new destination without guaranteed return; white, evacuation to a staffed emergency siding, with onward travel unresolved. Explain all three essential facts. Named restoration needs a usable record; Bess can manage a controlled diversion; a coalition can organize willing passengers; a fragment supports a proposed route; Ione can authorize a specified new place. Other feasible solutions are welcome.",
              "approaches": [
                "Accept amber arrival or white emergency shelter.",
                "Use a recovered record to restore a named place for consenting passengers.",
                "Negotiate a new route using actual support or evidence.",
                "Separate consenting groups if supported by available routes.",
                "Propose a feasible alternative or deliberately refuse."
              ],
              "resolution": "State undisclosed baseline facts and visible costs. Review earned support and actual promises. Invite each player's intention or abstention. Baseline arrival or evacuation succeeds without a roll. For genuine uncertainty, adjudicate once under agreed rules; on setback apply the declared cost or safe fallback if available. Record actual fates, dissent and mixed outcomes using protected records or a custom outcome. Never choose an outcome merely because time expired.",
              "outcomes": [
                {
                  "label": "Arrival",
                  "effect": "Passengers reach a destination."
                },
                {
                  "label": "Evacuation",
                  "effect": "Passengers escape without restoring their homes."
                },
                {
                  "label": "Costly diversion",
                  "effect": "The route changes at an established cost."
                },
                {
                  "label": "Lost route",
                  "effect": "The train completes its journey; record its actual consequences."
                },
                {
                  "label": "Other outcome",
                  "effect": "Record the table's resolution."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 12,
                  "procedure": "Allow about 3 minutes for facts and options, 4 for intentions, 3 for adjudication, 2 for actual consequences."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 30,
                  "procedure": "Allow 5 minutes for stakes and earned options, 10 for intentions, 10 for decision and uncertainty, 5 for recording consequences. Compress repeated negotiation rather than dissent; finish earlier if resolved."
                }
              ]
            }
          ],
          "production": {
            "npcs": [
              {
                "name": "Ione Vale",
                "role": "Conductor on duty",
                "motivation": "Find a safe destination; avoid responsibility for an earlier loss.",
                "secret": "She signed a manifest surrendering Mara's brother's destination. She can authorize an unlisted route by accepting responsibility; she cannot restore a name she does not know."
              },
              {
                "name": "Bess Rook",
                "role": "Engine driver",
                "motivation": "Keep passengers and crew safe.",
                "secret": "The furnace consumes the possibility of returning to discarded places, not people. Disengaging at the junction is safe after the points are set. She will help if offered a credible safety plan."
              },
              {
                "name": "Tamsin Reed",
                "role": "Dining steward",
                "motivation": "Give vulnerable passengers a voice.",
                "secret": "She wants a new future rather than her old obligations. She can organize consenting passengers, not dissenters."
              },
              {
                "name": "Mira Fen",
                "role": "Passenger",
                "motivation": "Find the house where she left a lamp burning.",
                "secret": "Her ticket contains Bellweather. She shares it if asked; she does not want promises the party cannot keep."
              }
            ],
            "handouts": [
              {
                "title": "Final junction route board",
                "text": "AMBER — Unnamed destination. Safe arrival; no guaranteed restoration.\nWHITE — Emergency siding. Safe shelter; onward journey unresolved.\nBLUE — Unlisted route. Requires credible means and authorization or another established solution.\nNAMED RESTORATION — Use an actual recovered record.\nNo passenger must accept another's destination."
              }
            ]
          }
        }
      ]
    },
    {
      "id": "train-closure",
      "title": "Arrival",
      "kind": "closure",
      "minutes": 15,
      "scenes": [
        {
          "id": "arrival",
          "title": "The next morning",
          "minutes": 15,
          "location": "GM determines",
          "purpose": "Close passenger and character arcs.",
          "readAloud": "The doors open. The sound outside is unfamiliar — or painfully familiar. Your last ticket no longer changes. It holds a single word you may choose for yourself.",
          "encounters": [
            {
              "id": "train-epilogue",
              "title": "One last ticket",
              "kind": "Epilogue",
              "minutes": 10,
              "required": true,
              "situation": "Describe the actual outcome only: arrival, restored place, new route, shelter, refusal, mixed result or other resolution. Revisit commitments and dissent. Invite each character to decide what they carry forward.",
              "approaches": [
                "Name a detail of the destination or shelter.",
                "Reflect on a promise or relationship.",
                "Give one sentence or gesture, or pass."
              ],
              "resolution": "Summarize material consequences. Invite each player to add a personal consequence or pass. Distinguish unresolved future questions from the resolved central situation. Stop the clock; request optional anonymous feedback after play.",
              "outcomes": [
                {
                  "label": "Story concluded",
                  "effect": "The route and its consequences are recorded."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 4,
                  "procedure": "State the actual material outcome; invite one brief reflection per player or pass."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 10,
                  "procedure": "Describe actual arrival or shelter and consequences of commitments; invite short personal epilogues without adding a mandatory conflict."
                }
              ]
            }
          ],
          "production": {
            "npcs": [],
            "handouts": [
              {
                "title": "One last ticket",
                "text": "ARRIVAL: __________________\nWhat I carry forward: __________________\nWhat I choose to leave behind (optional): __________________"
              }
            ]
          }
        }
      ]
    }
  ],
  "method": {
    "version": 1,
    "archetype": "Revelation",
    "theme": "Are we defined by the experiences we retain, or by the decisions we make after losing them?",
    "units": [
      {
        "encounter": "board",
        "functions": [
          "inciting"
        ],
        "essential": "Destinations vanished; the junction is an actionable objective.",
        "alternative": "Frame the party already aboard by agreement.",
        "protected": "Personal stakes and refusal."
      },
      {
        "encounter": "tickets",
        "functions": [
          "exploration",
          "transformation"
        ],
        "essential": "Tickets retain destination fragments.",
        "alternative": "Junction reveals baseline route and costs; no free ledger.",
        "protected": "Earned records and facts."
      },
      {
        "encounter": "driver",
        "functions": [
          "exploration",
          "transformation"
        ],
        "essential": "The engine consumes discarded destinations.",
        "alternative": "Explain baseline choices at junction; no unearned assistance.",
        "protected": "Assistance, conditions and refusals."
      },
      {
        "encounter": "coalition",
        "functions": [
          "exploration",
          "transformation"
        ],
        "essential": "Passengers have competing preferences.",
        "alternative": "Invite preferences at junction; no assumed mandate.",
        "protected": "Promises, dissent and cooperation."
      },
      {
        "encounter": "luggage-choice",
        "functions": [
          "exploration",
          "transformation"
        ],
        "essential": "Destinations relate to earlier choices.",
        "alternative": "Offer a future to accept or reject at junction.",
        "protected": "Privacy and recovered records."
      },
      {
        "encounter": "conductor-choice",
        "functions": [
          "exploration",
          "transformation"
        ],
        "essential": "The signal marks a consequential choice.",
        "alternative": "State baseline options without granting trust.",
        "protected": "Terms, trust and refusals."
      },
      {
        "encounter": "switch",
        "functions": [
          "exploration",
          "transformation",
          "culmination"
        ],
        "essential": "Establish viable options and stakes; resolve the defining choice.",
        "alternative": "State all three essential facts; offer amber arrival and white siding, review earned opportunities, and invite actual choices.",
        "protected": "All earned resources, relationships, facts and intentions."
      },
      {
        "encounter": "train-epilogue",
        "functions": [
          "consequence"
        ],
        "essential": "Establish material and personal consequences.",
        "alternative": "Concise summary and one reflection per player.",
        "protected": "Actual outcome and character ownership."
      }
    ],
    "opportunities": [
      {
        "title": "Accept the offered route",
        "detail": "Amber reaches a safe unnamed destination; no guaranteed restoration. White emergency siding is also available without earned assistance.",
        "requires": []
      },
      {
        "title": "Restore a named destination",
        "detail": "Use a complete recovered record; respect restrictions and consent.",
        "requires": [
          {
            "encounter": "tickets",
            "outcome": "Names recovered"
          }
        ]
      },
      {
        "title": "Controlled diversion",
        "detail": "Bess operates the points under the actual safety plan.",
        "requires": [
          {
            "encounter": "driver",
            "outcome": "Driver assists"
          }
        ]
      },
      {
        "title": "Collective alternative",
        "detail": "Organize consenting passengers; preserve dissent.",
        "requires": [
          {
            "encounter": "coalition",
            "outcome": "Coalition formed"
          }
        ]
      },
      {
        "title": "Route using recovered memories",
        "detail": "The fragment is evidence, not a complete record.",
        "requires": [
          {
            "encounter": "luggage-choice",
            "outcome": "Record recovered"
          }
        ]
      },
      {
        "title": "Conductor's alternative",
        "detail": "Ione can sign a specified destination if she accepts responsibility and passengers consent.",
        "requires": [
          {
            "encounter": "conductor-choice",
            "outcome": "Conductor trusts party"
          }
        ]
      }
    ],
    "terminal": "State remaining conflict, visible stakes and safe baseline routes where still available. Invite each player to state one final intention or abstain. Resolve genuine uncertainty under agreed rules. Preserve facts, assets, promises and dissent. Record actual fates and invite brief epilogues or pass. Never silently award success or advance fictional time.",
    "state": {
      "version": 1,
      "variables": [
        {
          "id": "ledger",
          "dimension": "assets",
          "title": "Destination ledger",
          "initial": "Not obtained",
          "encounter": "tickets",
          "values": [
            "Not obtained",
            "Full record recovered",
            "Partial record recovered",
            "No record obtained"
          ],
          "effects": [
            {
              "outcome": "Names recovered",
              "value": "Full record recovered"
            },
            {
              "outcome": "Partial record",
              "value": "Partial record recovered"
            },
            {
              "outcome": "No record",
              "value": "No record obtained"
            }
          ]
        },
        {
          "id": "driver-support",
          "dimension": "relationships",
          "title": "Driver's assistance",
          "initial": "Not negotiated",
          "encounter": "driver",
          "values": [
            "Not negotiated",
            "Assistance earned",
            "Conditional terms — consult actual record",
            "Refused"
          ],
          "effects": [
            {
              "outcome": "Driver assists",
              "value": "Assistance earned"
            },
            {
              "outcome": "Conditional assistance",
              "value": "Conditional terms — consult actual record"
            },
            {
              "outcome": "Driver refuses",
              "value": "Refused"
            }
          ]
        },
        {
          "id": "passengers",
          "dimension": "relationships",
          "title": "Passenger coalition",
          "initial": "No established agreement",
          "encounter": "coalition",
          "values": [
            "No established agreement",
            "Collective agreement",
            "Divided preferences",
            "No mandate"
          ],
          "effects": [
            {
              "outcome": "Coalition formed",
              "value": "Collective agreement"
            },
            {
              "outcome": "Divided passengers",
              "value": "Divided preferences"
            },
            {
              "outcome": "Coalition rejected",
              "value": "No mandate"
            }
          ]
        },
        {
          "id": "memory",
          "dimension": "assets",
          "title": "Personal destination fragment",
          "initial": "Not obtained",
          "encounter": "luggage-choice",
          "values": [
            "Not obtained",
            "Fragment recovered",
            "Privacy preserved",
            "Record unavailable"
          ],
          "effects": [
            {
              "outcome": "Record recovered",
              "value": "Fragment recovered"
            },
            {
              "outcome": "Memory protected",
              "value": "Privacy preserved"
            },
            {
              "outcome": "Record lost",
              "value": "Record unavailable"
            }
          ]
        },
        {
          "id": "conductor",
          "dimension": "relationships",
          "title": "Conductor's support",
          "initial": "Not negotiated",
          "encounter": "conductor-choice",
          "values": [
            "Not negotiated",
            "Trust earned",
            "Conditional offer — consult actual record",
            "Trust withheld"
          ],
          "effects": [
            {
              "outcome": "Conductor trusts party",
              "value": "Trust earned"
            },
            {
              "outcome": "Terms offered",
              "value": "Conditional offer — consult actual record"
            },
            {
              "outcome": "Trust withheld",
              "value": "Trust withheld"
            }
          ]
        },
        {
          "id": "arrival",
          "dimension": "world",
          "title": "Passengers' fate",
          "initial": "Undecided",
          "encounter": "switch",
          "values": [
            "Undecided",
            "Reached a destination",
            "Escaped without restored homes",
            "Route changed at a cost",
            "Journey completed; consult actual outcome"
          ],
          "effects": [
            {
              "outcome": "Arrival",
              "value": "Reached a destination"
            },
            {
              "outcome": "Evacuation",
              "value": "Escaped without restored homes"
            },
            {
              "outcome": "Costly diversion",
              "value": "Route changed at a cost"
            },
            {
              "outcome": "Lost route",
              "value": "Journey completed; consult actual outcome"
            }
          ]
        }
      ],
      "facts": [
        {
          "id": "destinations",
          "title": "Missing destinations",
          "statement": "Passengers' original destinations have vanished.",
          "essential": true,
          "sources": [
            {
              "encounter": "board",
              "delivery": "Conductor explains the missing destinations and the junction."
            },
            {
              "encounter": "tickets",
              "delivery": "Compare passengers' tickets with the blank timetable."
            },
            {
              "encounter": "switch",
              "delivery": "State the missing destinations and baseline crisis before the final decision."
            }
          ]
        },
        {
          "id": "fuel",
          "title": "The engine's cost",
          "statement": "The railway consumes discarded destinations to keep moving.",
          "essential": true,
          "sources": [
            {
              "encounter": "driver",
              "delivery": "Inspect discarded maps and hear the driver's explanation."
            },
            {
              "encounter": "conductor-choice",
              "delivery": "Ask the conductor what the final signal costs."
            },
            {
              "encounter": "switch",
              "delivery": "Explain the engine's dependence on discarded destinations before adjudicating the chosen route."
            }
          ]
        },
        {
          "id": "junction",
          "title": "A consequential choice",
          "statement": "At the junction, an offered route can be accepted or refused; other approaches depend on the established situation.",
          "essential": true,
          "sources": [
            {
              "encounter": "conductor-choice",
              "delivery": "Explain the final signal and visible costs."
            },
            {
              "encounter": "coalition",
              "delivery": "Discuss passengers' different desired destinations and their right to refuse."
            },
            {
              "encounter": "switch",
              "delivery": "Present the offered route, risks, refusal or evacuation, and actual earned alternatives."
            }
          ]
        }
      ]
    }
  }
};
