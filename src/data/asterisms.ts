export interface Asterism {
  id: string
  name: string
  popularity: number
  starIds: string[]
  connections: Array<[string, string]>
}

export const ASTERISMS: Asterism[] = [
  {
    id: 'orions-belt',
    name: "Orion's Belt",
    popularity: 5,
    starIds: ['hyg_25865', 'hyg_26246', 'hyg_26662'],
    connections: [['hyg_25865', 'hyg_26246'], ['hyg_26246', 'hyg_26662']],
  },
  {
    id: 'big-dipper',
    name: 'Big Dipper',
    popularity: 5,
    starIds: ['hyg_53905', 'hyg_53754', 'hyg_57828', 'hyg_59592', 'hyg_62757', 'hyg_65173', 'hyg_67088'],
    connections: [
      ['hyg_53905', 'hyg_53754'], ['hyg_53754', 'hyg_57828'], ['hyg_57828', 'hyg_59592'], ['hyg_59592', 'hyg_53905'],
      ['hyg_59592', 'hyg_62757'], ['hyg_62757', 'hyg_65173'], ['hyg_65173', 'hyg_67088'],
    ],
  },
  {
    id: 'summer-triangle',
    name: 'Summer Triangle',
    popularity: 4,
    starIds: ['hyg_90979', 'hyg_97338', 'hyg_101767'],
    connections: [['hyg_90979', 'hyg_97338'], ['hyg_97338', 'hyg_101767'], ['hyg_101767', 'hyg_90979']],
  },
  {
    id: 'great-square-of-pegasus',
    name: 'Great Square of Pegasus',
    popularity: 4,
    starIds: ['hyg_676', 'hyg_1065', 'hyg_113603', 'hyg_113521'],
    connections: [['hyg_676', 'hyg_1065'], ['hyg_1065', 'hyg_113603'], ['hyg_113603', 'hyg_113521'], ['hyg_113521', 'hyg_676']],
  },
]
