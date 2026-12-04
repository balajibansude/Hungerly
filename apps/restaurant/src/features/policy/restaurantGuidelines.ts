/**
 * SwaadNow Restaurant Guidelines & Terms and Conditions (Version 1.0), reproduced verbatim from
 * "SwaadNow Restaurant Guideline.pdf". Do not summarise or reword: to change any text, update the
 * source document first and then mirror the change here.
 */

export type GuidelineBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'bullets'; items: string[] }
  | { kind: 'clauses'; items: GuidelineClause[] }
  | { kind: 'subheading'; text: string }
  | { kind: 'fields'; items: { label: string; value: string }[] };

export interface GuidelineClause {
  no: string;
  text: string;
  bullets?: string[];
}

export interface GuidelineSection {
  no: string;
  title: string;
  blocks: GuidelineBlock[];
}

export const GUIDELINES_TITLE = 'Restaurant Guidelines & Terms and Conditions';
export const GUIDELINES_EYEBROW = 'Restaurant partner • India';

/** Page 3 heading that opens the full terms. */
export const GUIDELINES_AGREEMENT = {
  eyebrow: 'Terms & Conditions',
  title: 'Restaurant Partner Agreement',
  subtitle: 'Swaad Now – Food Ordering & Delivery Application. Terms for restaurant owners.',
} as const;

export const GUIDELINES_COVER = {
  version: '1.0',
  effectiveDate: '[Insert Date]',
  lastUpdated: '4 December 2026',
  legalEntity: '[Registered Legal Entity Name]',
  footer: 'swaadnow.com',
} as const;

/** Page 2 of the PDF: the summary cards and the "Please remember" list. */
export const GUIDELINES_SUMMARY = {
  intro: 'A quick guide to partnering with Swaad Now. The full terms follow on the next pages.',
  cards: [
    {
      title: 'Before you start',
      text: 'Submit genuine, valid documents: FSSAI, PAN, GST where applicable, bank proof, menu and photos. Keep them up to date and tell us about any change.',
    },
    {
      title: 'Orders',
      text: 'Keep operating hours updated. Accept or reject orders promptly and prepare them within the estimated time. Do not delay or unnecessarily reject confirmed orders.',
    },
    {
      title: 'Food quality and packaging',
      text: 'Prepare food hygienically with clean, leak-proof packaging. Include promised utensils and sauces, and disclose known ingredients and allergens.',
    },
    {
      title: 'Menu and pricing',
      text: 'Keep item names, prices, photos and availability accurate. Do not advertise false discounts or misleading descriptions.',
    },
    {
      title: 'Commission and settlement',
      text: 'Commission is 20%, deducted from eligible order proceeds before settlement. Settlements are paid weekly to your verified bank account.',
    },
    {
      title: 'Delivery handover',
      text: 'Verify the order details and hand over only to the assigned delivery partner. Tell operations about any handover delay.',
    },
    {
      title: 'Cancellations and refunds',
      text: 'Cancelling more than 3 orders in a week attracts a penalty. Tell us at once if you cannot fulfil an order. No deduction on an unsupported allegation.',
    },
    {
      title: 'Compliance and support',
      text: 'Use customer data only to fulfil orders. Cooperate with complaints and verification, and keep licences valid: expiry can lead to suspension.',
    },
  ],
  reminders: [
    'Give accurate registration and business information.',
    'Keep your FSSAI licence and permissions valid.',
    'Do not misuse or share customer information.',
    'Honour accepted orders and promotions.',
    'Be respectful to delivery partners and customers.',
    'Do not manipulate orders, reviews or ratings.',
    'More than 3 cancellations in a week means a penalty.',
  ],
} as const;

export const GUIDELINES_SECTIONS: GuidelineSection[] = [
  {
    no: '01',
    title: 'Introduction',
    blocks: [
      { kind: 'paragraph', text: 'Welcome to Swaad Now!' },
      {
        kind: 'paragraph',
        text: 'Swaad Now is an online food ordering and delivery marketplace that connects restaurants with customers through its digital platform.',
      },
      {
        kind: 'paragraph',
        text: 'This Restaurant Partner Agreement establishes the terms and conditions under which restaurants can list their businesses, receive customer orders and sell food and beverages through the Swaad Now application.',
      },
      {
        kind: 'paragraph',
        text: 'By registering as a restaurant partner, accepting orders or using the Swaad Now platform, the restaurant owner agrees to comply with this agreement.',
      },
      {
        kind: 'paragraph',
        text: 'The purpose of this agreement is to establish a transparent, professional and mutually beneficial business relationship between Swaad Now and its restaurant partners.',
      },
    ],
  },
  {
    no: '02',
    title: 'Definitions',
    blocks: [
      { kind: 'paragraph', text: 'For this agreement:' },
      {
        kind: 'bullets',
        items: [
          'Swaad Now / Company: The business operating the Swaad Now platform.',
          'Restaurant Partner: A restaurant, hotel, café, food outlet or other food business registered on Swaad Now.',
          'Customer: An individual placing a food order through the Swaad Now application.',
          "Delivery Partner: A person assigned through Swaad Now's delivery network to collect and deliver customer orders.",
          'Platform: The Swaad Now customer application, restaurant application, website, dashboard and associated services.',
          'Order: A food or beverage order placed by a customer through Swaad Now.',
          'Commission: The agreed percentage or amount payable to Swaad Now for facilitating orders through the platform.',
          'Settlement: The payment transferred to the restaurant after applicable deductions and adjustments.',
        ],
      },
    ],
  },
  {
    no: '03',
    title: 'Purpose of the Partnership',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '3.1.', text: 'Swaad Now provides restaurants with a digital platform to display menus, reach customers and receive online food orders.' },
          { no: '3.2.', text: 'Restaurant partners can use the platform to increase their online visibility and generate additional business.' },
          { no: '3.3.', text: 'Swaad Now facilitates order management, customer ordering, payment collection and delivery coordination.' },
          { no: '3.4.', text: 'Restaurants are responsible for food preparation, quality, packaging and timely order handover.' },
          { no: '3.5.', text: 'Swaad Now arranges delivery through its delivery-partner network.' },
          { no: '3.6.', text: 'This agreement does not create a partnership firm, joint venture, employer-employee relationship or franchise arrangement between Swaad Now and the restaurant.' },
        ],
      },
    ],
  },
  {
    no: '04',
    title: 'Restaurant Registration and Documentation',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '4.1.', text: 'Every restaurant partner must provide accurate business and ownership information.' },
          {
            no: '4.2.',
            text: 'The restaurant may be required to submit the following documents:',
            bullets: [
              "Restaurant owner's Aadhaar or other accepted identity proof.",
              'PAN card of the proprietor or business entity, as applicable.',
              'FSSAI Registration or Licence.',
              'GST Registration Certificate, where applicable.',
              'Shop and Establishment Registration or other applicable local permissions.',
              'Restaurant address proof.',
              'Bank account details and cancelled cheque or bank proof.',
              'Restaurant contact number.',
              'Official email address.',
              'Restaurant name and business details.',
              'Menu with item names and prices.',
              'Food photographs, restaurant logo and other listing materials.',
            ],
          },
          { no: '4.3.', text: 'Restaurant partners must ensure that all submitted documents are genuine, valid and up to date.' },
          { no: '4.4.', text: 'Swaad Now may request additional documentation for verification or legal compliance.' },
          { no: '4.5.', text: 'Restaurant partners must immediately inform Swaad Now of any changes to ownership, business address, bank details, licences or other important registration information.' },
          { no: '4.6.', text: 'Swaad Now may reject, suspend or deactivate a restaurant listing if mandatory documentation is missing, invalid or misleading.' },
        ],
      },
    ],
  },
  {
    no: '05',
    title: 'Restaurant Responsibilities',
    blocks: [
      { kind: 'paragraph', text: 'The restaurant partner agrees to:' },
      {
        kind: 'clauses',
        items: [
          { no: '5.1.', text: "Prepare food according to the customer's confirmed order." },
          { no: '5.2.', text: 'Maintain appropriate food quality, hygiene and safety standards.' },
          { no: '5.3.', text: 'Use fresh, suitable and legally permitted ingredients.' },
          { no: '5.4.', text: 'Follow all applicable FSSAI requirements and food safety regulations.' },
          { no: '5.5.', text: 'Ensure that food is properly packed and ready for collection.' },
          { no: '5.6.', text: 'Maintain accurate menus, descriptions, prices and item availability.' },
          { no: '5.7.', text: 'Keep restaurant operating hours updated in the application.' },
          { no: '5.8.', text: 'Accept or reject incoming orders promptly.' },
          { no: '5.9.', text: 'Avoid accepting orders that cannot reasonably be prepared or fulfilled.' },
          { no: '5.10.', text: 'Ensure that customers receive the correct food items and quantities.' },
          { no: '5.11.', text: "Cooperate with Swaad Now's customer support and operations teams when resolving complaints." },
          { no: '5.12.', text: 'Treat Swaad Now delivery partners professionally and respectfully.' },
          { no: '5.13.', text: 'Maintain all licences, registrations and permissions required to operate the restaurant.' },
        ],
      },
    ],
  },
  {
    no: '06',
    title: 'Order Acceptance and Preparation',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '6.1.', text: 'Restaurant partners will receive customer orders through the Swaad Now restaurant application or designated order-management system.' },
          { no: '6.2.', text: 'Restaurants must monitor incoming orders during their declared operating hours.' },
          { no: '6.3.', text: 'Restaurants must accept or reject orders within the operational response time communicated by Swaad Now.' },
          { no: '6.4.', text: 'Once an order is accepted, the restaurant is expected to prepare it within the estimated preparation time.' },
          { no: '6.5.', text: 'Restaurants must not deliberately delay, ignore or unnecessarily reject confirmed orders.' },
          { no: '6.6.', text: 'If an item becomes unavailable, the restaurant must immediately update its availability or inform Swaad Now.' },
          { no: '6.7.', text: 'Restaurants must not substitute food items without appropriate customer consent.' },
          { no: '6.8.', text: 'Repeated order rejection, unreasonable preparation delays or failure to fulfil confirmed orders may result in a warning, temporary suspension or removal from the platform.' },
          { no: '6.9.', text: 'A restaurant that cancels more than three (3) orders in a single week shall be subject to a penalty, as set out in clause 12.10.' },
        ],
      },
    ],
  },
  {
    no: '07',
    title: 'Food Quality, Hygiene and Packaging',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '7.1.', text: 'The restaurant partner is responsible for the quality and safety of all food supplied through Swaad Now.' },
          { no: '7.2.', text: 'Food must be prepared in hygienic conditions in accordance with applicable food safety laws.' },
          { no: '7.3.', text: 'Restaurants must ensure proper handling, storage and preparation of food.' },
          { no: '7.4.', text: 'Food packaging must be clean, suitable, secure and appropriate for the item being delivered.' },
          { no: '7.5.', text: 'Packaging must prevent leakage, spillage and avoidable contamination during transportation.' },
          { no: '7.6.', text: 'Restaurants must provide appropriate utensils, napkins, sauces and other inclusions where promised in the menu or order.' },
          { no: '7.7.', text: 'Restaurants must accurately disclose known ingredients and allergen information where required.' },
          { no: '7.8.', text: 'Swaad Now may investigate complaints relating to food quality, incorrect items, hygiene or packaging.' },
          { no: '7.9.', text: 'Repeated or serious food safety violations may result in immediate suspension or removal from the platform, without prejudice to legal reporting obligations.' },
        ],
      },
    ],
  },
  {
    no: '08',
    title: 'Menu, Pricing and Product Information',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '8.1.', text: 'Restaurants must provide accurate menu information, including item names, descriptions, prices and photographs.' },
          { no: '8.2.', text: 'Restaurants are responsible for ensuring that menu prices are current and correct.' },
          { no: '8.3.', text: 'Restaurants must immediately inform Swaad Now about changes in prices or item availability.' },
          { no: '8.4.', text: 'Menu items must comply with applicable food safety and labelling requirements.' },
          { no: '8.5.', text: 'Restaurants must not list prohibited, illegal or unauthorised food products.' },
          { no: '8.6.', text: 'Restaurants must not advertise false discounts, misleading descriptions or unavailable items.' },
          { no: '8.7.', text: 'Swaad Now may request corrections to inaccurate menu information.' },
          { no: '8.8.', text: 'Restaurants must obtain appropriate rights and permissions for photographs, logos and other content submitted for their listings.' },
        ],
      },
    ],
  },
  {
    no: '09',
    title: 'Commission and Commercial Terms',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '9.1.', text: 'Swaad Now shall charge the restaurant partner a commission for orders received through the platform.' },
          { no: '9.2.', text: 'The commission percentage or fixed amount shall be mutually agreed upon and documented before activation.' },
          { no: '9.3.', text: 'Commission may vary depending on the commercial arrangement agreed with individual restaurant partners.' },
          { no: '9.4.', text: 'Any applicable taxes on commission, platform fees or other services shall be handled in accordance with applicable tax laws.' },
          { no: '9.5.', text: 'The restaurant partner agrees that applicable commissions and agreed charges may be deducted from eligible order proceeds before settlement.' },
          { no: '9.6.', text: 'No new commission rate or commercial fee shall be imposed without appropriate notice and communication to the restaurant partner.' },
          { no: '9.7.', text: 'Any change in commercial terms should be documented and accepted by both parties.' },
        ],
      },
      { kind: 'subheading', text: 'Restaurant-Specific Commercial Terms' },
      {
        kind: 'bullets',
        items: [
          'Agreed Commission: 20%',
          'Additional Platform Fee: [As mutually agreed]',
          'Promotional Contribution: [If applicable]',
          'Other Charges: [As mutually agreed]',
          'Cancellation Penalty: [Penalty amount / action to be specified]',
        ],
      },
    ],
  },
  {
    no: '10',
    title: 'Payment and Settlement Policy',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '10.1.', text: 'Swaad Now will maintain order and transaction records for restaurant partners.' },
          { no: '10.2.', text: 'Restaurant settlements will be calculated based on completed and eligible orders.' },
          {
            no: '10.3.',
            text: 'The following may be adjusted while calculating settlements:',
            bullets: [
              'Applicable platform commission.',
              'Agreed service or promotional charges.',
              'Approved customer refunds attributable to the restaurant.',
              'Penalties applicable under clause 12.10.',
              'Other mutually agreed or legally permissible deductions.',
            ],
          },
          { no: '10.4.', text: 'Settlements shall be transferred to the verified bank account provided by the restaurant partner.' },
          { no: '10.5.', text: 'Settlements will be made on a weekly cycle, unless otherwise mutually agreed in writing.' },
          { no: '10.6.', text: 'Any settlement discrepancy must be reported to Swaad Now with the relevant order details.' },
          { no: '10.7.', text: 'Swaad Now will investigate genuine settlement disputes and provide appropriate clarification.' },
          { no: '10.8.', text: 'Restaurants must immediately notify Swaad Now of any changes in their registered bank account.' },
          { no: '10.9.', text: 'Swaad Now shall not be responsible for delays caused solely by banking institutions or payment service providers, subject to applicable law.' },
        ],
      },
      { kind: 'subheading', text: 'Settlement Details' },
      {
        kind: 'bullets',
        items: [
          'Settlement Frequency: Weekly',
          'Settlement Method: Bank Transfer',
          'Restaurant Bank Account: [Verified Account]',
          'Settlement Contact: [Registered Contact Number]',
        ],
      },
    ],
  },
  {
    no: '11',
    title: 'Delivery Management',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '11.1.', text: 'Swaad Now will arrange delivery through its delivery-partner network.' },
          { no: '11.2.', text: 'Restaurant partners are responsible for preparing and packaging orders before delivery-partner collection.' },
          { no: '11.3.', text: 'Restaurants must hand over the correct order to the assigned delivery partner.' },
          { no: '11.4.', text: 'Restaurants must verify the order identification details before handover.' },
          { no: '11.5.', text: 'Restaurants must not hand over an order to an unauthorised person.' },
          { no: '11.6.', text: 'Restaurants should ensure that accepted orders are ready within the estimated preparation time.' },
          { no: '11.7.', text: "Any order handover delay must be communicated to Swaad Now's operations team." },
          { no: '11.8.', text: 'Delivery partners are responsible for collecting and transporting orders after handover, subject to their applicable operational responsibilities.' },
          { no: '11.9.', text: 'Swaad Now will coordinate with delivery partners to address delivery-related complaints.' },
          { no: '11.10.', text: 'Responsibility for a particular loss, damage or delay will be assessed based on the circumstances and applicable law.' },
        ],
      },
    ],
  },
  {
    no: '12',
    title: 'Order Cancellation and Refunds',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '12.1.', text: 'Customers may request free cancellation before the restaurant accepts the order, in accordance with the customer cancellation policy.' },
          { no: '12.2.', text: 'Once a restaurant accepts an order, preparation may begin.' },
          { no: '12.3.', text: 'Restaurants should not independently cancel confirmed orders without a valid operational reason.' },
          { no: '12.4.', text: 'If an accepted order cannot be fulfilled, the restaurant must immediately notify Swaad Now.' },
          {
            no: '12.5.',
            text: 'Refund requests may arise due to:',
            bullets: [
              'Incorrect food items.',
              'Missing items.',
              'Poor or unacceptable food quality.',
              'Food safety concerns.',
              'Restaurant cancellation.',
              'Non-fulfilment of an accepted order.',
              'Other valid customer complaints.',
            ],
          },
          { no: '12.6.', text: 'Swaad Now may investigate complaints and request supporting information from the restaurant.' },
          { no: '12.7.', text: 'Where a complaint is attributable to the restaurant, the restaurant may be responsible for the corresponding financial adjustment, subject to verification, the agreed commercial terms and applicable law.' },
          { no: '12.8.', text: 'No deduction shall be made solely on the basis of an unsupported allegation.' },
          { no: '12.9.', text: 'Swaad Now will handle customer refunds in accordance with its applicable Refund Policy and legal obligations.' },
          { no: '12.10.', text: 'If a restaurant cancels more than three (3) orders in a single week, a penalty shall apply for that week, as specified in the Restaurant-Specific Commercial Terms. Cancellations by the restaurant after order acceptance, and orders the restaurant fails to fulfil, count towards this limit. Cancellations that are caused by Swaad Now, by the customer or by a force majeure event shall not count.' },
          { no: '12.11.', text: 'Any penalty under clause 12.10 may be adjusted against the restaurant\'s settlement, and Swaad Now will share the order details on which it is based.' },
        ],
      },
    ],
  },
  {
    no: '13',
    title: 'Customer Complaints and Dispute Resolution',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '13.1.', text: 'Restaurant partners must cooperate with Swaad Now in resolving customer complaints.' },
          { no: '13.2.', text: 'Restaurants may be asked to provide order records, preparation details or other relevant information.' },
          { no: '13.3.', text: 'Complaints shall be investigated fairly.' },
          { no: '13.4.', text: 'Repeated complaints concerning food quality, hygiene, incorrect orders or poor service may result in corrective action.' },
          { no: '13.5.', text: 'Serious food safety concerns may result in immediate suspension pending investigation.' },
          { no: '13.6.', text: 'Restaurant partners must not directly threaten, harass or intimidate customers or delivery partners.' },
        ],
      },
    ],
  },
  {
    no: '14',
    title: 'Offers, Discounts and Promotional Campaigns',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '14.1.', text: 'Swaad Now may provide restaurants with opportunities to participate in promotional campaigns.' },
          { no: '14.2.', text: 'Restaurant participation in paid or restaurant-funded promotions shall be based on mutually agreed terms.' },
          { no: '14.3.', text: 'The responsibility for discount funding must be communicated clearly before a promotion begins.' },
          { no: '14.4.', text: 'Restaurants must honour promotions that they have accepted and that remain valid.' },
          { no: '14.5.', text: 'Restaurants must not independently misuse Swaad Now promotional codes or customer offers.' },
          { no: '14.6.', text: 'Swaad Now may discontinue or modify future promotional campaigns, subject to agreed commitments and applicable law.' },
        ],
      },
    ],
  },
  {
    no: '15',
    title: 'Exclusivity and Customer Relationships',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '15.1.', text: 'Unless a separate written exclusivity arrangement is agreed upon, restaurant partners are free to list their businesses on other food delivery platforms.' },
          { no: '15.2.', text: 'Restaurants must not misuse customer information obtained through Swaad Now.' },
          { no: '15.3.', text: 'Restaurants must not use customer details for unauthorised marketing, solicitation or unrelated purposes.' },
          { no: '15.4.', text: 'Restaurants must not manipulate orders, reviews, ratings or promotional campaigns.' },
          { no: '15.5.', text: 'Nothing in this agreement prevents customers from exercising their lawful rights to communicate with restaurants.' },
        ],
      },
    ],
  },
  {
    no: '16',
    title: 'Intellectual Property and Brand Usage',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '16.1.', text: 'Swaad Now owns or holds the rights to its brand name, logo, application, software and platform design.' },
          { no: '16.2.', text: "Restaurant partners must not use Swaad Now's brand or logo for unauthorised commercial purposes." },
          { no: '16.3.', text: 'Restaurants grant Swaad Now a limited, non-exclusive, royalty-free permission to use their approved business name, logo, menu and photographs for listing, promotion and order fulfilment on the platform.' },
          { no: '16.4.', text: "This permission will continue during the restaurant's participation on the platform and for reasonable purposes connected with completing transactions and retaining legally required records after termination." },
          { no: '16.5.', text: 'Restaurants must ensure that the content they provide does not violate third-party intellectual property rights.' },
        ],
      },
    ],
  },
  {
    no: '17',
    title: 'Confidentiality and Data Protection',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '17.1.', text: 'Restaurant partners must protect confidential business and operational information received from Swaad Now.' },
          { no: '17.2.', text: 'Customer information must only be used for legitimate order fulfilment and related permitted purposes.' },
          { no: '17.3.', text: 'Restaurants must not sell, share, publish or misuse customer information.' },
          { no: '17.4.', text: 'Restaurants must take reasonable measures to protect any personal information they access.' },
          { no: '17.5.', text: 'Any suspected unauthorised disclosure or misuse of customer information must be promptly reported to Swaad Now.' },
          { no: '17.6.', text: 'Both parties shall comply with applicable data protection and privacy laws.' },
        ],
      },
    ],
  },
  {
    no: '18',
    title: 'Inspection and Compliance',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '18.1.', text: 'Restaurants must maintain all licences, registrations and permissions required for their operations.' },
          { no: '18.2.', text: 'Restaurants must comply with applicable FSSAI requirements, food safety standards, hygiene requirements and local regulations.' },
          { no: '18.3.', text: 'Swaad Now may request updated compliance documents.' },
          { no: '18.4.', text: 'Swaad Now may investigate credible complaints relating to food safety, misleading information or operational misconduct.' },
          { no: '18.5.', text: 'Restaurant partners must cooperate with reasonable verification and compliance requests.' },
          { no: '18.6.', text: 'Swaad Now may suspend a listing if required documents expire, are found invalid or serious compliance concerns arise.' },
        ],
      },
    ],
  },
  {
    no: '19',
    title: 'Suspension and Termination',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '19.1.', text: 'Either party may request termination of the partnership by providing [15] days\' written notice, unless otherwise mutually agreed.' },
          {
            no: '19.2.',
            text: 'Swaad Now may immediately suspend or terminate a restaurant listing in cases involving:',
            bullets: [
              'Expired or invalid mandatory licences.',
              'Serious food safety violations.',
              'Fraudulent activity.',
              'Repeated fake or unfulfilled orders.',
              'Misuse of customer information.',
              'Serious misconduct.',
              'Repeated violation of this agreement.',
              'Directions from a competent government authority.',
            ],
          },
          { no: '19.3.', text: 'Wherever reasonably possible, the restaurant will be informed of the reason for suspension or termination.' },
          { no: '19.4.', text: 'Restaurants may request a review of an account restriction.' },
          { no: '19.5.', text: 'Upon termination, Swaad Now may deactivate the restaurant listing.' },
          { no: '19.6.', text: 'Pending settlements and legitimate outstanding adjustments will be reconciled and processed in accordance with the agreement and applicable law.' },
          { no: '19.7.', text: 'Termination shall not remove obligations or liabilities that arose before termination.' },
        ],
      },
    ],
  },
  {
    no: '20',
    title: 'Indemnification',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '20.1.', text: 'Each party shall be responsible for its own acts, omissions and breaches of applicable law.' },
          {
            no: '20.2.',
            text: 'The restaurant partner shall be responsible, to the extent legally attributable to it, for claims, losses or liabilities arising from:',
            bullets: [
              'Unsafe or contaminated food.',
              'Incorrect ingredients or misleading food information.',
              'Food preparation and hygiene violations.',
              'Invalid licences or permissions.',
              'Breach of third-party intellectual property rights.',
              'Fraudulent or unlawful restaurant activities.',
            ],
          },
          { no: '20.3.', text: 'Swaad Now shall remain responsible for its own contractual and statutory obligations.' },
          { no: '20.4.', text: 'Nothing in this clause shall exclude liability that cannot legally be excluded.' },
        ],
      },
    ],
  },
  {
    no: '21',
    title: 'Limitation of Liability',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '21.1.', text: 'Both parties shall make reasonable efforts to fulfil their responsibilities under this agreement.' },
          { no: '21.2.', text: 'Neither party shall be liable for indirect losses to the extent such exclusion is permitted by law.' },
          { no: '21.3.', text: 'Neither party shall be relieved of liability for fraud, wilful misconduct or any liability that cannot legally be excluded.' },
          { no: '21.4.', text: 'Responsibility for delivery incidents, customer complaints and financial adjustments shall be determined according to the circumstances, the parties\' respective obligations and applicable law.' },
        ],
      },
    ],
  },
  {
    no: '22',
    title: 'Force Majeure',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Neither party shall be held responsible for a failure or delay caused by circumstances beyond reasonable control, including natural disasters, floods, fires, government restrictions, strikes, civil disturbances or major network failures.',
      },
      { kind: 'paragraph', text: 'The affected party shall inform the other party as soon as reasonably possible.' },
    ],
  },
  {
    no: '23',
    title: 'Changes to the Agreement',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '23.1.', text: 'Swaad Now may propose updates to these Terms & Conditions when necessary.' },
          { no: '23.2.', text: 'Material changes to commercial terms, commission or settlement arrangements shall be communicated to restaurant partners.' },
          { no: '23.3.', text: 'Changes requiring restaurant acceptance shall become effective after the restaurant partner accepts the revised terms.' },
          { no: '23.4.', text: 'Updated terms will be made available through the platform or official communication channels.' },
        ],
      },
    ],
  },
  {
    no: '24',
    title: 'Governing Law and Jurisdiction',
    blocks: [
      { kind: 'paragraph', text: 'This agreement shall be governed by the laws of India.' },
      { kind: 'paragraph', text: 'Any disputes shall be addressed through good-faith discussions between the parties.' },
      {
        kind: 'paragraph',
        text: 'If a dispute cannot be resolved amicably, it may be referred to the competent courts having jurisdiction, subject to applicable law.',
      },
    ],
  },
  {
    no: '25',
    title: 'General Provisions',
    blocks: [
      {
        kind: 'clauses',
        items: [
          { no: '25.1.', text: "This agreement represents the general terms governing the restaurant's participation on Swaad Now." },
          { no: '25.2.', text: 'Restaurant-specific commission, settlement and promotional arrangements may be recorded separately.' },
          { no: '25.3.', text: 'If any provision is held invalid or unenforceable, the remaining provisions shall continue to apply.' },
          { no: '25.4.', text: 'No provision shall be interpreted as removing mandatory legal rights or obligations.' },
        ],
      },
    ],
  },
  {
    no: '',
    title: 'Restaurant Partner Acceptance',
    blocks: [
      {
        kind: 'paragraph',
        text: 'By signing this agreement or electronically accepting it through the Swaad Now Restaurant Application, the restaurant partner confirms that:',
      },
      {
        kind: 'clauses',
        items: [
          { no: '1.', text: 'The information and documents submitted are accurate.' },
          { no: '2.', text: 'The restaurant has read and understood these Terms & Conditions.' },
          { no: '3.', text: "The restaurant agrees to follow Swaad Now's operational and food safety requirements." },
          { no: '4.', text: 'The restaurant accepts the separately agreed commission and settlement arrangements.' },
          { no: '5.', text: "The restaurant agrees to cooperate with Swaad Now in fulfilling customer orders." },
        ],
      },
    ],
  },
  {
    no: '',
    title: 'Restaurant Details',
    blocks: [
      {
        kind: 'fields',
        items: [
          { label: 'Restaurant Name', value: '' },
          { label: 'Legal Business Name', value: '' },
          { label: 'Owner / Authorised Representative', value: '' },
          { label: 'Registered Address', value: '' },
          { label: 'Mobile Number', value: '' },
          { label: 'Email Address', value: '' },
          { label: 'FSSAI Licence / Registration Number', value: '' },
          { label: 'Agreed Commission', value: '20%' },
          { label: 'Settlement Cycle', value: 'Weekly' },
          { label: 'Cancellation Penalty (over 3 a week)', value: '' },
          { label: 'Date of Acceptance', value: '' },
        ],
      },
    ],
  },
  {
    no: '',
    title: 'Signatures',
    blocks: [
      { kind: 'subheading', text: 'For SWAAD NOW' },
      {
        kind: 'fields',
        items: [
          { label: 'Representative', value: '' },
          { label: 'Designation', value: '' },
          { label: 'Date', value: '' },
          { label: 'Signature', value: '' },
        ],
      },
      { kind: 'subheading', text: 'Restaurant Partner' },
      {
        kind: 'fields',
        items: [
          { label: 'Name', value: '' },
          { label: 'Designation', value: '' },
          { label: 'Date', value: '' },
          { label: 'Signature', value: '' },
        ],
      },
    ],
  },
] as const;

export const GUIDELINES_CONTACT = {
  heading: 'CONTACT US',
  lines: [
    'Website: www.swaadnow.com  |  Email: info@swaadnow.com  |  Contact: 9145450307',
  ],
  thanks: 'THANK YOU FOR PARTNERING WITH SWAAD NOW!',
  tagline: 'Growing Together. Serving Better.',
} as const;
