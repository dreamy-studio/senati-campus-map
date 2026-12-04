export type PanelId = 'conversation' | 'city-facts'

export interface ConversationTurn {
  speaker: string
  text: string
}

interface BasePanelPage {
  id: PanelId
  label: string
  title: string
}

export interface ConversationPage extends BasePanelPage {
  kind: 'conversation'
  turns: ConversationTurn[]
}

export interface BulletsPage extends BasePanelPage {
  kind: 'bullets'
  items: string[]
}

export type PanelPage = ConversationPage | BulletsPage

const conversation: ConversationPage = {
  id: 'conversation',
  label: 'Conversation',
  title: 'A conversation about Carabayork',
  kind: 'conversation',
  turns: [
    {
      speaker: 'Alonso',
      text: 'Hello! Welcome to our city. Its name is Carabayork, and our slogan is "A beautiful place to live." It is located in the northern part of Lima, Perú, My city is modern, green, and safe.',
    },
    {
      speaker: 'Josselyn',
      text: 'Hi everyone! In Carabayork, there are many important places for daily life. There is a school, a supermarket, a hospital, a shopping mall, a pharmacy, a cinema, a public library, a restaurant, a police station, a bakery, a bus station, a central park, a sports center, and a residential area.',
    },
    {
      speaker: 'Kira',
      text: 'There is a hospital next to the pharmacy, and there is a park between the public library and the restaurant. Also, the supermarket is behind the shopping mall, the restaurant is across from the central park, and there is a bus station in front of the cinema.',
    },
    {
      speaker: 'Alonso',
      text: 'People can exercise in the sports center, and people can relax on the beach across from the sports center. Also, people can travel around the city by bus, taxi, car, or bicycle, and they can also walk.',
    },
    {
      speaker: 'Josselyn',
      text: 'Our city is special because it protects the environment with parks, recycling bins, and many trees. It is also very safe because there are police officers, traffic lights, security cameras, and streetlights.',
    },
    {
      speaker: 'Kira',
      text: 'Plus, Carabayork helps people have a better life because it has a school, a hospital, shops, and recreational places for everyone. I love my city because it is a truly beautiful place to live!',
    },
  ],
}

const cityFacts: BulletsPage = {
  id: 'city-facts',
  label: 'City facts',
  title: 'Carabayork at a glance',
  kind: 'bullets',
  items: [
    'My city is modern, green and safe.',
    'There is a hospital next to the pharmacy.',
    'There is a park between the public library and the restaurant.',
    'The supermarket is behind the shopping mall.',
    'The restaurant is across from the central park.',
    'People can exercise in the sports center.',
    'There is a bus station in front of the cinema.',
    'People can relax on the beach across from the sports center.',
  ],
}

export const PANEL_PAGES: readonly PanelPage[] = [conversation, cityFacts]

export const PANEL_BY_ID: Record<PanelId, PanelPage> = {
  conversation,
  'city-facts': cityFacts,
}
