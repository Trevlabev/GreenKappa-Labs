const sample = {
  "type": "finite.adventure",
  "version": 1,
  "id": "midnight",
  "title": "The City That Dies at Midnight",
  "author": "GreenKappa Labs",
  "duration": 240,
  "reserve": 15,
  "premise": "A city is being erased from history. What will remain when midnight arrives?",
  "beats": [
    {
      "id": "opening",
      "title": "The first disappearance",
      "kind": "opening",
      "minutes": 20,
      "scenes": [
        {
          "id": "square",
          "title": "The vanishing square",
          "minutes": 20,
          "location": "Central square",
          "purpose": "Establish the erasure and personal stakes.",
          "readAloud": "A building folds into a single black line. The crowd turns away, already forgetting it existed.",
          "encounters": [
            {
              "id": "witness",
              "title": "Witness the impossible",
              "kind": "Social",
              "minutes": 15,
              "required": true,
              "situation": "A frightened witness remembers the building. Ask the party what they want to preserve.",
              "approaches": [
                "Question the witness",
                "Investigate the vanished building",
                "Help the crowd"
              ],
              "resolution": "Ask each player for a stake; reveal the city's deadline and the available leads, even if the witness cannot help.",
              "outcomes": [
                {
                  "label": "Stakes established",
                  "effect": "The party knows the city will vanish at midnight."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 6,
                  "procedure": "Establish a personal stake for each character and reveal the deadline; summarize the crowd's response."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 15,
                  "procedure": "A frightened witness remembers the building. Ask the party what they want to preserve."
                }
              ]
            }
          ],
          "production": {
            "npcs": [
              {
                "name": "The Witness",
                "role": "Survivor",
                "motivation": "Find someone who believes the building existed.",
                "secret": "The witness remembers the disappearance even as others forget."
              }
            ],
            "handouts": [
              {
                "title": "The missing address",
                "text": "An address on a scrap of paper. The street still exists; the building does not."
              }
            ]
          }
        }
      ]
    },
    {
      "id": "investigation",
      "title": "A city coming apart",
      "kind": "elastic",
      "minutes": 125,
      "scenes": [
        {
          "id": "archives",
          "title": "Forgotten archives",
          "minutes": 30,
          "location": "Municipal archive",
          "purpose": "Reveal the broken pact.",
          "readAloud": "The clerk labels books whose titles are dissolving.",
          "encounters": [
            {
              "id": "ledger",
              "title": "Recover the ledger",
              "kind": "Investigation",
              "minutes": 20,
              "required": false,
              "situation": "The clerk wants protection before releasing the ledger.",
              "approaches": [
                "Negotiate protection",
                "Search the stacks",
                "Follow the disappearing records"
              ],
              "resolution": "Offer one final approach: recover the core evidence, recover it at a cost, or leave without it. Record the actual outcome.",
              "outcomes": [
                {
                  "label": "Pact understood",
                  "effect": "Unlock renegotiation of the pact."
                },
                {
                  "label": "Knowledge at a cost",
                  "effect": "Unlock renegotiation; record the debt to the clerk."
                },
                {
                  "label": "Leave empty-handed",
                  "effect": "No knowledge advantage."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 8,
                  "procedure": "Ask for one final approach to obtaining the ledger, then apply success, cost or retreat."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 20,
                  "procedure": "The clerk wants protection before releasing the ledger."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 30,
                  "procedure": "Explore the vanishing stacks and question the clerk before resolving the bargain. Do not require this clue for the finale."
                }
              ]
            }
          ],
          "production": {
            "map": "assets/scenes/archive-map.svg",
            "npcs": [
              {
                "name": "The Clerk",
                "role": "Archivist",
                "motivation": "Secure protection before handing over the ledger.",
                "secret": "The records contain evidence of the broken pact."
              }
            ],
            "handouts": [
              {
                "title": "Ledger fragment",
                "text": "One line is still legible: The debt was never paid. The city stands as collateral."
              }
            ]
          }
        },
        {
          "id": "cathedral",
          "title": "Empty cathedral",
          "minutes": 35,
          "location": "Abandoned sanctuary",
          "purpose": "Find a vessel for memories.",
          "readAloud": "Bells ring in an empty tower. The sanctuary has forgotten its god.",
          "encounters": [
            {
              "id": "guardian",
              "title": "The memory guardian",
              "kind": "Exploration",
              "minutes": 25,
              "required": false,
              "situation": "An echo guards the relic and demands a meaningful sacrifice.",
              "approaches": [
                "Bargain",
                "Bypass the guardian",
                "Offer a sacrifice"
              ],
              "resolution": "Resolve one final declared approach; if unresolved, offer a costly exchange or a retreat without the relic.",
              "outcomes": [
                {
                  "label": "Relic secured",
                  "effect": "Unlock preservation of memories."
                },
                {
                  "label": "Relic secured at a cost",
                  "effect": "Unlock preservation; record what was sacrificed."
                },
                {
                  "label": "Retreated",
                  "effect": "No relic advantage."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 10,
                  "procedure": "Resolve a single bargain, bypass or sacrifice; preserve earlier promises and costs."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 25,
                  "procedure": "An echo guards the relic and demands a meaningful sacrifice."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 35,
                  "procedure": "Investigate the crypt and its competing memories before resolving the relic's guardian."
                }
              ]
            }
          ],
          "production": {
            "npcs": [
              {
                "name": "The Memory Guardian",
                "role": "Relic keeper",
                "motivation": "Demand a meaningful sacrifice in exchange for the relic.",
                "secret": "The guardian is an echo of the sanctuary."
              }
            ]
          }
        },
        {
          "id": "executioner",
          "title": "The city's executioner",
          "minutes": 30,
          "location": "Council chambers",
          "purpose": "Learn the antagonist's motives.",
          "readAloud": "The executioner is calmly cataloguing the names of the condemned city.",
          "encounters": [
            {
              "id": "bargain",
              "title": "A terrible bargain",
              "kind": "Negotiation",
              "minutes": 20,
              "required": false,
              "situation": "The executioner believes the city must disappear to end generations of suffering.",
              "approaches": [
                "Offer an alternative",
                "Expose the old pact",
                "Challenge the executioner"
              ],
              "resolution": "Ask for the party's final offer. Adjudicate whether it earns cooperation, conditional help or refusal; do not erase previous promises.",
              "outcomes": [
                {
                  "label": "Ally recruited",
                  "effect": "Unlock redirection with the executioner."
                },
                {
                  "label": "Conditional assistance",
                  "effect": "Record the condition on help."
                },
                {
                  "label": "Refused",
                  "effect": "No assistance."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 8,
                  "procedure": "Ask for a final offer and determine whether the executioner accepts, conditions or refuses it."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 20,
                  "procedure": "The executioner believes the city must disappear to end generations of suffering."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 30,
                  "procedure": "Explore the executioner's history and the victims' competing claims before making a final offer."
                }
              ]
            }
          ],
          "production": {
            "npcs": [
              {
                "name": "The Executioner",
                "role": "Advocate of erasure",
                "motivation": "End generations of suffering.",
                "secret": "The executioner believes erasure is justified."
              }
            ]
          }
        },
        {
          "id": "district",
          "title": "The vanishing district",
          "minutes": 30,
          "location": "Outer streets",
          "purpose": "Give the party a chance to save citizens.",
          "readAloud": "Doorways vanish one at a time as people scramble for the city gates.",
          "encounters": [
            {
              "id": "rescue",
              "title": "Last evacuation",
              "kind": "Rescue",
              "minutes": 20,
              "required": false,
              "situation": "A crowd is trapped in the shrinking district.",
              "approaches": [
                "Clear an escape route",
                "Organize rescue teams",
                "Prioritize those in danger"
              ],
              "resolution": "Have the party choose who and what they can rescue with one final action. Adjudicate success, partial evacuation or failure.",
              "outcomes": [
                {
                  "label": "Citizens evacuated",
                  "effect": "Citizens already safe at finale."
                },
                {
                  "label": "Partial evacuation",
                  "effect": "Record who escaped and who remains."
                },
                {
                  "label": "Rescue failed",
                  "effect": "Citizens remain at risk."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 8,
                  "procedure": "Choose one rescue priority and adjudicate the attempt; record who remains endangered."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 20,
                  "procedure": "A crowd is trapped in the shrinking district."
                },
                {
                  "id": "expanded",
                  "label": "Expanded",
                  "minutes": 30,
                  "procedure": "Coordinate multiple rescue groups; track which endangered locations are abandoned."
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "id": "finale",
      "title": "The last minute",
      "kind": "finale",
      "minutes": 55,
      "scenes": [
        {
          "id": "pact",
          "title": "The source of the erasure",
          "minutes": 55,
          "location": "The boundary of reality",
          "purpose": "Resolve what survives the erasure.",
          "readAloud": "The last bell begins to ring. The city folds inward around the broken pact.",
          "encounters": [
            {
              "id": "decision",
              "title": "Decide the city's fate",
              "kind": "Climax",
              "minutes": 45,
              "required": true,
              "situation": "The pact is accessible even if no leads were investigated. Apply all recorded advantages and costs.",
              "approaches": [
                "Intervene directly",
                "Evacuate",
                "Use any earned alternatives",
                "Accept the erasure"
              ],
              "resolution": "Ask for one decisive commitment and adjudicate it using established resources, risks and prior results. Record what survives, what is lost and why. Do not select a victory automatically.",
              "outcomes": [
                {
                  "label": "Restoration",
                  "effect": "The city and its memories survive."
                },
                {
                  "label": "Preservation",
                  "effect": "Citizens survive; city vanishes."
                },
                {
                  "label": "Exchange",
                  "effect": "The city survives at an agreed cost."
                },
                {
                  "label": "Erasure",
                  "effect": "The city disappears; record surviving evidence."
                },
                {
                  "label": "Transformation",
                  "effect": "The city survives in an altered form."
                },
                {
                  "label": "Other resolution",
                  "effect": "Describe the actual result in notes."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 18,
                  "procedure": "Ask for a decisive commitment and adjudicate using accumulated advantages and costs."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 45,
                  "procedure": "The pact is accessible even if no leads were investigated. Apply all recorded advantages and costs."
                }
              ]
            }
          ]
        }
      ]
    },
    {
      "id": "closure",
      "title": "The morning after",
      "kind": "closure",
      "minutes": 25,
      "scenes": [
        {
          "id": "aftermath",
          "title": "What remains",
          "minutes": 25,
          "location": "After the last bell",
          "purpose": "Show consequences and close character arcs.",
          "readAloud": "Morning comes. Ask what each character remembers.",
          "encounters": [
            {
              "id": "epilogue",
              "title": "Final reflections",
              "kind": "Epilogue",
              "minutes": 15,
              "required": true,
              "situation": "Summarize the recorded outcome and invite one final reflection from each player.",
              "approaches": [
                "Describe what survives",
                "Invite each player to speak"
              ],
              "resolution": "Give one brief consequence per character and close the story.",
              "outcomes": [
                {
                  "label": "Story concluded",
                  "effect": "The table has recorded its ending."
                }
              ],
              "profiles": [
                {
                  "id": "brief",
                  "label": "Brief",
                  "minutes": 6,
                  "procedure": "Summarize the recorded ending and invite one short reflection per player."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 15,
                  "procedure": "Summarize the recorded outcome and invite one final reflection from each player."
                }
              ]
            }
          ]
        }
      ]
    }
  ]
};
