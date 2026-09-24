import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props {
  productName?: string
  amount?: string
  orderId?: string
  date?: string
}

const SITE = 'https://storekey.eu'

const Email = ({ productName, amount, orderId, date }: Props) => (
  <Html lang="it" dir="ltr">
    <Head />
    <Preview>Ricevuta del tuo acquisto su StoreKey.eu</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>StoreKey.eu 🇪🇺</Text>
        <Heading style={h1}>Grazie per il tuo acquisto</Heading>
        <Text style={text}>Il pagamento è stato confermato. Ecco il riepilogo del tuo ordine.</Text>
        <Section style={box}>
          <Text style={row}><strong>Prodotto:</strong> {productName || 'Prodotto digitale'}</Text>
          {amount && <Text style={row}><strong>Importo:</strong> {amount}</Text>}
          {date && <Text style={row}><strong>Data:</strong> {date}</Text>}
          {orderId && <Text style={row}><strong>Numero ordine:</strong> {orderId}</Text>}
        </Section>
        <Text style={text}>
          Per sicurezza la chiave non è inclusa in questa email: la trovi nella tua area personale.
        </Text>
        <Button style={button} href={`${SITE}/my-licenses`}>Vai alle mie licenze</Button>
        <Hr style={hr} />
        <Text style={small}>
          Hai acconsentito alla consegna immediata del contenuto digitale e riconosciuto che il diritto di recesso legale di 14 giorni è decaduto (art. 59, lett. o, Dir. 2011/83/UE). Resta valida la garanzia volontaria StoreKey: rimborso entro 1 mese + 14 giorni dall'acquisto se il prodotto non funziona o non corrisponde alla descrizione.
        </Text>
        <Text style={small}>Serve aiuto? Scrivi a support@mailcripty.com</Text>
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (d: Record<string, any>) => `Ricevuta d'acquisto — ${d.productName || 'StoreKey.eu'}`,
  displayName: "Ricevuta d'acquisto",
  previewData: { productName: 'Microsoft Office 2024', amount: '49,00 €', orderId: 'A1B2C3D4', date: '24/09/2026' },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '28px 25px', maxWidth: '560px' }
const brand = { color: '#0b1f4b', fontWeight: 'bold', fontSize: '18px', margin: '0 0 16px' }
const h1 = { color: '#0b1f4b', fontSize: '22px', margin: '0 0 12px' }
const text = { color: '#55575d', fontSize: '15px', lineHeight: '22px' }
const box = { backgroundColor: '#f4f6fb', borderRadius: '8px', padding: '12px 16px', margin: '16px 0' }
const row = { color: '#0b1f4b', fontSize: '14px', margin: '4px 0' }
const button = { backgroundColor: '#0b1f4b', color: '#f5c542', borderRadius: '8px', padding: '12px 22px', fontSize: '15px', fontWeight: 'bold', textDecoration: 'none' }
const hr = { borderColor: '#e5e7eb', margin: '24px 0 12px' }
const small = { color: '#8a8d94', fontSize: '12px', lineHeight: '18px' }
