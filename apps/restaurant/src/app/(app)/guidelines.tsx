import { Card, colors, Screen, screenGutter, ScreenHeader, spacing, Text } from '@hungerly/ui';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import {
  GUIDELINES_AGREEMENT,
  GUIDELINES_CONTACT,
  GUIDELINES_COVER,
  GUIDELINES_EYEBROW,
  GUIDELINES_SECTIONS,
  GUIDELINES_SUMMARY,
  GUIDELINES_TITLE,
  type GuidelineBlock,
  type GuidelineClause,
} from '@/features/policy/restaurantGuidelines';

/** The full SwaadNow restaurant guidelines and terms, read-only, in the document's own wording. */
export default function GuidelinesScreen() {
  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader onBack={() => router.back()} title="Guidelines & terms" />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Text variant="label" color="primaryText">{GUIDELINES_EYEBROW}</Text>
          <Text variant="h2">{GUIDELINES_TITLE}</Text>
          <View style={styles.facts}>
            <Fact label="Version" value={GUIDELINES_COVER.version} />
            <Fact label="Effective date" value={GUIDELINES_COVER.effectiveDate} />
            <Fact label="Last updated" value={GUIDELINES_COVER.lastUpdated} />
            <Fact label="Legal entity" value={GUIDELINES_COVER.legalEntity} />
          </View>
        </Card>

        <Card style={styles.card}>
          <Text variant="h3">Everything you need to know</Text>
          <Text variant="bodySmall" color="textSecondary">{GUIDELINES_SUMMARY.intro}</Text>
          {GUIDELINES_SUMMARY.cards.map((item) => (
            <View key={item.title} style={styles.summaryItem}>
              <Text variant="label" color="primaryText">{item.title}</Text>
              <Text variant="bodySmall" color="textSecondary">{item.text}</Text>
            </View>
          ))}
          <View style={styles.reminders}>
            <Text variant="label" color="accent">PLEASE REMEMBER</Text>
            {GUIDELINES_SUMMARY.reminders.map((text) => (
              <Bullet key={text} text={text} />
            ))}
          </View>
        </Card>

        <View style={styles.agreement}>
          <Text variant="label" color="accent">{GUIDELINES_AGREEMENT.eyebrow}</Text>
          <Text variant="h2">{GUIDELINES_AGREEMENT.title}</Text>
          <Text variant="bodySmall" color="textSecondary">{GUIDELINES_AGREEMENT.subtitle}</Text>
        </View>

        {GUIDELINES_SECTIONS.map((section) => (
          <Card key={section.title} style={styles.card}>
            <View style={styles.sectionHeading}>
              {section.no !== '' && <Text variant="h3" color="accent">{section.no}</Text>}
              <Text variant="h3">{section.title.toUpperCase()}</Text>
            </View>
            <Blocks blocks={section.blocks} />
          </Card>
        ))}

        <Card style={styles.card}>
          <Text variant="label" color="primaryText" align="center">{GUIDELINES_CONTACT.heading}</Text>
          {GUIDELINES_CONTACT.lines.map((line) => (
            <Text key={line} variant="bodySmall" color="textSecondary" align="center">{line}</Text>
          ))}
          <Text variant="h3" color="primaryText" align="center">{GUIDELINES_CONTACT.thanks}</Text>
          <Text variant="bodySmall" color="textSecondary" align="center">{GUIDELINES_CONTACT.tagline}</Text>
        </Card>

        <Text variant="caption" color="textSecondary" align="center">
          {GUIDELINES_COVER.footer}  |  9145450307  |  info@swaadnow.com
        </Text>
      </ScrollView>
    </Screen>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.fact}>
      <Text variant="caption" color="textSecondary">{label}</Text>
      <Text variant="bodySmall">{value}</Text>
    </View>
  );
}

function Bullet({ text }: { text: string }) {
  return (
    <View style={styles.bulletRow}>
      <View style={styles.bulletDot} />
      <Text variant="body" style={styles.flex}>{text}</Text>
    </View>
  );
}

function Clause({ clause }: { clause: GuidelineClause }) {
  return (
    <View style={styles.clauseBlock}>
      <View style={styles.clauseRow}>
        <Text variant="label" color="accent" style={styles.clauseNo}>{clause.no}</Text>
        <Text variant="body" style={styles.flex}>{clause.text}</Text>
      </View>
      {clause.bullets && (
        <View style={styles.nestedBullets}>
          {clause.bullets.map((text) => (
            <Bullet key={text} text={text} />
          ))}
        </View>
      )}
    </View>
  );
}

function Blocks({ blocks }: { blocks: readonly GuidelineBlock[] }) {
  return (
    <View style={styles.blocks}>
      {blocks.map((block, index) => {
        switch (block.kind) {
          case 'paragraph':
            return (
              <Text key={index} variant="body">{block.text}</Text>
            );
          case 'subheading':
            return (
              <Text key={index} variant="label" color="primaryText" style={styles.subheading}>
                {block.text}
              </Text>
            );
          case 'bullets':
            return (
              <View key={index} style={styles.nestedBullets}>
                {block.items.map((text) => (
                  <Bullet key={text} text={text} />
                ))}
              </View>
            );
          case 'clauses':
            return (
              <View key={index} style={styles.clauses}>
                {block.items.map((clause) => (
                  <Clause key={clause.no} clause={clause} />
                ))}
              </View>
            );
          case 'fields':
            return (
              <View key={index} style={styles.clauses}>
                {block.items.map((field) => (
                  <View key={field.label} style={styles.fieldRow}>
                    <Text variant="label">{field.label}</Text>
                    {field.value === '' ? (
                      <View style={styles.fieldLine} />
                    ) : (
                      <Text variant="body" style={styles.flex}>{field.value}</Text>
                    )}
                  </View>
                ))}
              </View>
            );
        }
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.lg, paddingHorizontal: screenGutter, paddingBottom: spacing['3xl'] },
  card: { padding: spacing.lg, gap: spacing.md },
  flex: { flex: 1 },
  agreement: { gap: spacing.xs, paddingTop: spacing.sm },
  facts: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  fact: { minWidth: '40%', gap: spacing.xs },
  summaryItem: { gap: spacing.xs },
  reminders: { gap: spacing.sm, paddingTop: spacing.sm },
  sectionHeading: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  blocks: { gap: spacing.md },
  subheading: { marginTop: spacing.xs },
  clauses: { gap: spacing.md },
  clauseBlock: { gap: spacing.sm },
  clauseRow: { flexDirection: 'row', gap: spacing.md },
  clauseNo: { width: 44 },
  nestedBullets: { gap: spacing.sm, paddingLeft: 44 },
  bulletRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginTop: 8,
    backgroundColor: colors.accent,
  },
  fieldRow: { gap: spacing.xs },
  fieldLine: { height: 1, marginTop: spacing.md, backgroundColor: colors.textSecondary },
});
