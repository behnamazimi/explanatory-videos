export interface Style {
  id: string;
  name: string;
  about: string;
  /** Pale colour behind the samples while this style is selected. */
  tint: string;
}

export const STYLES: Style[] = [
  {
    id: 'cinema',
    name: 'Cinema',
    about: 'A film trailer with a deep, slow voice.',
    tint: '#e3e3ea',
  },
  {
    id: 'papercut',
    name: 'Papercut',
    about: 'Layered paper sets under a studio lamp.',
    tint: '#fbe6d3',
  },
  {
    id: 'comic',
    name: 'Comic',
    about: 'An inked graphic novel, panel by panel.',
    tint: '#fff0ad',
  },
  {
    id: 'whiteboard',
    name: 'Whiteboard',
    about: 'An expert explains it on a whiteboard.',
    tint: '#e9eef0',
  },
  {
    id: 'sketch',
    name: 'Sketch',
    about: 'Hand-drawn boxes in the dark that keep changing.',
    tint: '#f0dcdb',
  },
  {
    id: 'pixel',
    name: 'Pixel',
    about: 'Pixel art scenes, like an indie game.',
    tint: '#e9e0f8',
  },
  {
    id: 'retro',
    name: 'Retro film',
    about: 'A 1960s science documentary with film grain.',
    tint: '#f3e6c8',
  },
  {
    id: 'bold',
    name: 'Bold type',
    about: 'Large type that appears as the voice says it.',
    tint: '#fff0ad',
  },
  {
    id: 'chat',
    name: 'Chat',
    about: 'Two people talk in a messaging app.',
    tint: '#eae4ff',
  },
  {
    id: 'blueprint',
    name: 'Blueprint',
    about: 'Engineering drawings, drawn line by line.',
    tint: '#d8e8f9',
  },
  {
    id: 'clean',
    name: 'Clean',
    about: 'Motion graphics with depth and soft light.',
    tint: '#e6ebfd',
  },
  {
    id: 'math',
    name: 'Math',
    about: 'Equations, graphs and 3D surfaces.',
    tint: '#d9f0f5',
  },
  {
    id: 'terminal',
    name: 'Terminal',
    about: 'Commands and their output in a terminal.',
    tint: '#dfe5f3',
  },
  {
    id: 'walkthrough',
    name: 'Walkthrough',
    about: 'One example, changed step by step on flat color.',
    tint: '#fbefbd',
  },
  {
    id: 'glyph',
    name: 'Glyph',
    about: 'Scenes made of typed characters that fly into the next.',
    tint: '#dcebf5',
  },
];
