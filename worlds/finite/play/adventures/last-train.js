const lastTrain = {
  "type": "finite.adventure",
  "version": 1,
  "id": "last-train",
  "title": "The Last Train to Nowhere",
  "author": "GreenKappa Labs",
  "duration": 120,
  "reserve": 10,
  "premise": "A midnight train is carrying passengers whose destinations have disappeared. Decide where they can go before the final station closes.",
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
          "readAloud": "The station clock strikes thirteen. A train pulls in with no destination displayed.",
          "encounters": [
            {
              "id": "board",
              "title": "Board the last train",
              "kind": "Social",
              "minutes": 10,
              "required": true,
              "situation": "A conductor offers passage. Every passenger has lost the place they were headed. The train will terminate in one hour of fictional time.",
              "approaches": [
                "Question the conductor",
                "Help a passenger",
                "Inspect the timetable"
              ],
              "resolution": "Reveal the deadline and offer the party a choice of investigations aboard the train.",
              "outcomes": [
                {
                  "label": "Boarded",
                  "effect": "The party knows the deadline and the conductor's offer."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 4,
                  "procedure": "Reveal the deadline, establish one personal stake, and board or follow the train by an alternative route."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 10,
                  "procedure": "A conductor offers passage. Every passenger has lost the place they were headed. The train will terminate in one hour of fictional time."
                }
              ]
            }
          ],
          "production": {
            "npcs": [
              {
                "name": "The Conductor",
                "role": "Railway employee",
                "motivation": "Bring passengers aboard before departure.",
                "secret": "The train has a final deadline."
              }
            ],
            "handouts": [
              {
                "title": "One-way ticket",
                "text": "Departure: Station Zero. Destination: [missing]. Valid until the final signal."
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
          "readAloud": "Tickets change their destinations every time you look away.",
          "encounters": [
            {
              "id": "tickets",
              "title": "Recover the lost names",
              "kind": "Investigation",
              "minutes": 8,
              "required": false,
              "situation": "Passengers have tickets bearing erased towns. The ticket inspector refuses to release the ledger.",
              "approaches": [
                "Negotiate access",
                "Examine tickets",
                "Interview passengers"
              ],
              "resolution": "Ask for one final method of discovering a destination; resolve access or a costly alternative.",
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
                  "procedure": "Offer one credible destination fragment; resolve access to the full ledger and record the cost."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 8,
                  "procedure": "Interview a passenger, examine tickets and negotiate access. Reveal fragments through credible engagement."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 10,
                  "procedure": "Explore a passenger's investment and a second record; add no obstacle simply to fill time."
                }
              ]
            }
          ],
          "production": {
            "map": "assets/scenes/carriage-map.svg",
            "npcs": [
              {
                "name": "The Ticket Inspector",
                "role": "Ledger custodian",
                "motivation": "Refuse unrestricted access to the passenger ledger.",
                "secret": "The tickets retain fragments of erased destinations."
              }
            ],
            "handouts": [
              {
                "title": "Ticket ledger extract",
                "text": "Three names, three blank destinations. A handwritten note: Do not discard the original tickets."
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
          "readAloud": "The boiler is filled with discarded maps rather than coal.",
          "encounters": [
            {
              "id": "driver",
              "title": "Negotiate with the driver",
              "kind": "Negotiation",
              "minutes": 10,
              "required": false,
              "situation": "The driver claims the railway survives by erasing destinations, and fears the consequences of disobedience.",
              "approaches": [
                "Offer an alternative",
                "Challenge the system",
                "Ask for technical assistance"
              ],
              "resolution": "Request the party's final offer. Determine whether the driver helps or refuses, preserving any concessions.",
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
                  "procedure": "Explain what the engine consumes and resolve one final offer."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 10,
                  "procedure": "Inspect the engine, explain its dependence on discarded destinations and negotiate assistance or another approach."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 12,
                  "procedure": "Explore the driver's conflicting loyalties or alternate fuel. Preserve concessions."
                }
              ]
            }
          ],
          "production": {
            "npcs": [
              {
                "name": "The Driver",
                "role": "Engineer",
                "motivation": "Keep the railway functioning and avoid punishment.",
                "secret": "The engine consumes erased destinations."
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
          "readAloud": "Every place setting bears a name. The food tastes like a meal you once forgot.",
          "encounters": [
            {
              "id": "coalition",
              "title": "Build a passenger coalition",
              "kind": "Social",
              "minutes": 6,
              "required": false,
              "situation": "Some passengers want their homes restored; others want a new life.",
              "approaches": [
                "Hear competing priorities",
                "Propose an agreement",
                "Offer separate destinations"
              ],
              "resolution": "Ask for one final approach; adjudicate the actual result and preserve all commitments.",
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
                  "procedure": "Present two preferences; ask for one proposal."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 6,
                  "procedure": "Hear two perspectives, permit a proposal and establish responses."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 8,
                  "procedure": "Invite a personal memory and compromise; record dissent."
                }
              ]
            }
          ]
        },
        {
          "id": "luggage",
          "title": "Luggage compartment",
          "minutes": 7,
          "location": "Luggage compartment",
          "purpose": "Reveal the link between memories and destinations.",
          "readAloud": "A suitcase rattles. Its label is written in familiar handwriting.",
          "encounters": [
            {
              "id": "luggage-choice",
              "title": "Open the impossible luggage",
              "kind": "Investigation",
              "minutes": 5,
              "required": false,
              "situation": "Luggage contains traces of choices made before boarding. A case may belong to a character if they agree.",
              "approaches": [
                "Inspect a label",
                "Ask permission to open a case",
                "Leave a memory private"
              ],
              "resolution": "Ask for one final approach; adjudicate the actual result and preserve all commitments.",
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
                  "procedure": "Offer one record and a choice about access."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 5,
                  "procedure": "Inspect two cases and establish what is disclosed."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 7,
                  "procedure": "Explore a relationship to a recovered object; demand no confession."
                }
              ]
            }
          ]
        },
        {
          "id": "observation",
          "title": "Observation carriage",
          "minutes": 8,
          "location": "Observation carriage",
          "purpose": "Expose the costs of the junction.",
          "readAloud": "Vanished places drift beyond the glass like reflections on water.",
          "encounters": [
            {
              "id": "conductor-choice",
              "title": "Ask about the final signal",
              "kind": "Negotiation",
              "minutes": 6,
              "required": false,
              "situation": "The conductor knows an alternate route but fears responsibility.",
              "approaches": [
                "Ask for the truth",
                "Offer to share responsibility",
                "Refuse the terms"
              ],
              "resolution": "Ask for one final approach; adjudicate the actual result and preserve all commitments.",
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
                  "procedure": "Explain the signal and ask for one commitment."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 6,
                  "procedure": "Discuss the conductor's fears, then negotiate or refuse."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 8,
                  "procedure": "Invite discussion of responsibility; preserve freedom to refuse."
                }
              ]
            }
          ]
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
          "readAloud": "Three lines extend into darkness. The signal is changing.",
          "encounters": [
            {
              "id": "switch",
              "title": "Choose the final route",
              "kind": "Climax",
              "minutes": 30,
              "required": true,
              "situation": "The final junction is accessible without previous investigations. The party can stop, divert, restore a destination, or accept the railway's terms according to the established fiction.",
              "approaches": [
                "Stop and evacuate",
                "Divert the train",
                "Use recovered names or help",
                "Accept the railway's terms"
              ],
              "resolution": "Ask for the final route and adjudicate its risks using established resources and discoveries. Record who arrives and what is lost.",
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
                  "procedure": "Ask for a final commitment, resolve its uncertainty, and record the passengers' fate."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 30,
                  "procedure": "The final junction is accessible without previous investigations. The party can stop, divert, restore a destination, or accept the railway's terms according to the established fiction."
                }
              ]
            }
          ]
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
          "readAloud": "The doors open. What lies beyond them depends on the route you chose.",
          "encounters": [
            {
              "id": "train-epilogue",
              "title": "One last ticket",
              "kind": "Epilogue",
              "minutes": 10,
              "required": true,
              "situation": "Summarize the fate of the passengers and invite each character's final reflection.",
              "approaches": [
                "Describe the destination",
                "Reflect on the journey"
              ],
              "resolution": "Give each player one short final reflection and close the adventure.",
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
                  "procedure": "Summarize the outcome and invite one brief reflection per player."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 10,
                  "procedure": "Summarize the fate of the passengers and invite each character's final reflection."
                }
              ]
            }
          ]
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
        "alternative": "Frame the crisis directly and explain baseline options.",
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
        "detail": "Describe destination and risks before players decide.",
        "requires": []
      },
      {
        "title": "Restore a named destination",
        "detail": "Use the recovered ledger.",
        "requires": [
          {
            "encounter": "tickets",
            "outcome": "Names recovered"
          }
        ]
      },
      {
        "title": "Controlled diversion",
        "detail": "Use earned technical assistance.",
        "requires": [
          {
            "encounter": "driver",
            "outcome": "Driver assists"
          }
        ]
      },
      {
        "title": "Collective alternative",
        "detail": "Respect dissent and commitments.",
        "requires": [
          {
            "encounter": "coalition",
            "outcome": "Coalition formed"
          }
        ]
      },
      {
        "title": "Route using recovered memories",
        "detail": "Use the fragment as evidence, not automatic success.",
        "requires": [
          {
            "encounter": "luggage-choice",
            "outcome": "Record recovered"
          }
        ]
      },
      {
        "title": "Conductor's alternative",
        "detail": "Offer the earned route; players may refuse.",
        "requires": [
          {
            "encounter": "conductor-choice",
            "outcome": "Conductor trusts party"
          }
        ]
      }
    ],
    "terminal": "State the remaining conflict and visible stakes. Invite each player to declare one final intention or abstain. Resolve uncertainty with agreed rules or explicitly agreed abbreviated procedures. Preserve facts, resources and commitments. Record the actual result and invite one brief epilogue per player. Never silently award success or advance fictional time.",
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
