import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props {
  name?: string
  email?: string
  subject?: string
  message?: string
}

const Email = ({ name, email, subject, message }: Props) => (
  <Html lang="it" dir="ltr">
    <Head />
    <Preview>Nuovo messaggio dal modulo Informazioni</Preview>
    <Body style={main}>
      <Container style={container}>
        <Heading style={h1}>Nuovo messaggio dal modulo Informazioni</Heading>
        <Text style={row}><strong>Da:</strong> {name || '—'} ({email || '—'})</Text>
        <Text style={row}><strong>Oggetto:</strong> {subject || '—'}</Text>
        <Section style={box}>
          <Text style={msg}>{message || ''}</Text>
        </Section>
        {email ? (
          <Button style={btn} href={`mailto:${email}?subject=${encodeURIComponent('Re: ' + (subject || 'StoreKey.eu'))}`}>
            Rispondi a {email}
          </Button>
        ) : null}
        <Text style={small}>Scrivi sempre all'indirizzo del cliente ({email || '—'}), non all'indirizzo di invio automatico.</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => `[Info] ${d.subject || 'Nuovo messaggio'}`,
  displayName: 'Avviso modulo Informazioni',
  to: 'info@mailcripty.com',
  previewData: { name: 'Mario Rossi', email: 'mario@example.com', subject: 'Collaborazione', message: 'Vorrei informazioni per vendere i miei software.' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '28px 25px', maxWidth: '560px' }
const h1 = { color: '#0b1f4b', fontSize: '20px', margin: '0 0 12px' }
const row = { color: '#0b1f4b', fontSize: '14px', margin: '4px 0' }
const box = { backgroundColor: '#f4f6fb', borderRadius: '8px', padding: '12px 16px', margin: '16px 0' }
const msg = { color: '#333333', fontSize: '14px', lineHeight: '21px', whiteSpace: 'pre-wrap' as const }
const small = { color: '#8a8d94', fontSize: '12px' }
const btn = { backgroundColor: '#0b1f4b', color: '#ffffff', borderRadius: '8px', padding: '12px 18px', fontSize: '14px', textDecoration: 'none', display: 'inline-block', margin: '8px 0 16px' }
