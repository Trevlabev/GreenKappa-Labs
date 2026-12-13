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
          "minutes": 25,
          "location": "Passenger carriage",
          "purpose": "Discover where the passengers came from.",
          "readAloud": "Tickets change their destinations every time you look away.",
          "encounters": [
            {
              "id": "tickets",
              "title": "Recover the lost names",
              "kind": "Investigation",
              "minutes": 20,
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
                  "minutes": 8,
                  "procedure": "Identify one destination from the available evidence, or record that the attempt failed."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 20,
                  "procedure": "Passengers have tickets bearing erased towns. The ticket inspector refuses to release the ledger."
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
          "minutes": 20,
          "location": "Engine compartment",
          "purpose": "Discover why the train cannot stop.",
          "readAloud": "The boiler is filled with discarded maps rather than coal.",
          "encounters": [
            {
              "id": "driver",
              "title": "Negotiate with the driver",
              "kind": "Negotiation",
              "minutes": 15,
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
                  "minutes": 6,
                  "procedure": "Ask for one final offer and determine the driver's response."
                },
                {
                  "id": "standard",
                  "label": "Standard",
                  "minutes": 15,
                  "procedure": "The driver claims the railway survives by erasing destinations, and fears the consequences of disobedience."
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
  ]
};
