require('dotenv').config();
const { pool } = require('./pool');

const SEED_REQUESTS = [
  // --- OPEN (7) ---
  {
    customer_name: 'Aarav Sharma',
    customer_email: 'aarav.sharma@example.com',
    customer_phone: '+91-9820112233',
    order_number: 'ORD-2026-9001',
    item_name: 'ErgoMesh Office Chair Cushion',
    quantity: 1,
    reason: 'Damaged',
    status: 'Open',
    resolution: null,
    refund_amount: null,
    days_ago: 0.2,
    notes: [
      {
        author_name: 'Priya Nair',
        body: 'Customer attached packaging photos showing torn outer foam layer on arrival.',
        hours_after: 1,
      },
    ],
  },
  {
    customer_name: 'Meera Kulkarni',
    customer_email: 'meera.k@example.com',
    customer_phone: '+91-9811445566',
    order_number: 'ORD-2026-9002',
    item_name: 'Bamboo Cooling Pillow (Standard)',
    quantity: 2,
    reason: 'Wrong Item',
    status: 'Open',
    resolution: null,
    refund_amount: null,
    days_ago: 0.5,
    notes: [
      {
        author_name: 'Rohan Deshmukh',
        body: 'Warehouse slip shows King size packed instead of Standard. Awaiting batch check.',
        hours_after: 2,
      },
    ],
  },
  {
    customer_name: 'Kabir Verma',
    customer_email: 'kabir.verma@example.com',
    customer_phone: '+91-9900123456',
    order_number: 'ORD-2026-8812',
    item_name: 'AeroMesh Running Shoes - UK 9',
    quantity: 1,
    reason: 'Size Issue',
    status: 'Open',
    resolution: null,
    refund_amount: null,
    days_ago: 0.8,
    notes: [
      {
        author_name: 'Ananya Rao',
        body: 'Re-raised after earlier request was rejected; customer supplied courier delay proof showing delivery was 3 days ago.',
        hours_after: 1,
      },
    ],
  },
  {
    customer_name: 'Neha Joshi',
    customer_email: 'neha.joshi@example.com',
    customer_phone: '+91-9765432109',
    order_number: 'ORD-2026-9004',
    item_name: 'Insulated Steel Travel Mug 500ml',
    quantity: 1,
    reason: 'Not As Described',
    status: 'Open',
    resolution: null,
    refund_amount: null,
    days_ago: 1.1,
    notes: [],
  },
  {
    customer_name: 'Vikram Patel',
    customer_email: 'vikram.patel@example.com',
    customer_phone: '+91-9898765432',
    order_number: 'ORD-2026-9005',
    item_name: 'Minimalist Leather Card Holder',
    quantity: 1,
    reason: 'Changed Mind',
    status: 'Open',
    resolution: null,
    refund_amount: null,
    days_ago: 1.4,
    notes: [],
  },
  {
    customer_name: 'Sanya Malhotra',
    customer_email: 'sanya.m@example.com',
    customer_phone: '+91-9819283746',
    order_number: 'ORD-2026-9006',
    item_name: 'Ceramic Pour-Over Coffee Dripper',
    quantity: 1,
    reason: 'Damaged',
    status: 'Open',
    resolution: null,
    refund_amount: null,
    days_ago: 1.7,
    notes: [
      {
        author_name: 'Priya Nair',
        body: 'Hairline crack along spout reported within 24 hours of delivery.',
        hours_after: 3,
      },
    ],
  },
  {
    customer_name: 'Devansh Gupta',
    customer_email: 'devansh.g@example.com',
    customer_phone: null,
    order_number: 'ORD-2026-9007',
    item_name: 'Cotton Linen Overshirt - Olive L',
    quantity: 1,
    reason: 'Size Issue',
    status: 'Open',
    resolution: null,
    refund_amount: null,
    days_ago: 2.0,
    notes: [],
  },

  // --- IN REVIEW (7) ---
  {
    customer_name: 'Ishita Banerjee',
    customer_email: 'ishita.b@example.com',
    customer_phone: '+91-9830112244',
    order_number: 'ORD-2026-8911',
    item_name: 'Memory Foam Lumbar Support Roll',
    quantity: 1,
    reason: 'Damaged',
    status: 'In Review',
    resolution: null,
    refund_amount: null,
    days_ago: 2.5,
    notes: [
      {
        author_name: 'Rohan Deshmukh',
        body: 'Moved to In Review. Requested close-up photo of broken buckle clip.',
        hours_after: 4,
      },
      {
        author_name: 'Rohan Deshmukh',
        body: 'Photo received and verified. Checking warehouse stock for replacement option.',
        hours_after: 18,
      },
    ],
  },
  {
    customer_name: 'Arjun Menon',
    customer_email: 'arjun.menon@example.com',
    customer_phone: '+91-9845001122',
    order_number: 'ORD-2026-8912',
    item_name: 'USB-C Braided Fast Charge Cable (2m)',
    quantity: 3,
    reason: 'Wrong Item',
    status: 'In Review',
    resolution: null,
    refund_amount: null,
    days_ago: 3.0,
    notes: [
      {
        author_name: 'Ananya Rao',
        body: 'Customer received Lightning cables instead of USB-C. Confirming SKU barcode with fulfillment.',
        hours_after: 5,
      },
    ],
  },
  {
    customer_name: 'Riya Chatterjee',
    customer_email: 'riya.c@example.com',
    customer_phone: '+91-9874556677',
    order_number: 'ORD-2026-8913',
    item_name: 'Merino Wool Crewneck Sweater - M',
    quantity: 1,
    reason: 'Size Issue',
    status: 'In Review',
    resolution: null,
    refund_amount: null,
    days_ago: 3.3,
    notes: [
      {
        author_name: 'Priya Nair',
        body: 'Customer prefers size L replacement if available before Friday.',
        hours_after: 6,
      },
    ],
  },
  {
    customer_name: 'Siddharth Iyer',
    customer_email: 'siddharth.iyer@example.com',
    customer_phone: '+91-9444123789',
    order_number: 'ORD-2026-8914',
    item_name: 'Portable LED Desk Lamp',
    quantity: 1,
    reason: 'Not As Described',
    status: 'In Review',
    resolution: null,
    refund_amount: null,
    days_ago: 3.8,
    notes: [
      {
        author_name: 'Ananya Rao',
        body: 'Product page listed warm-white dimmer; customer reports single brightness mode only. Escalated to catalog team.',
        hours_after: 8,
      },
    ],
  },
  {
    customer_name: 'Tanvi Deshpande',
    customer_email: 'tanvi.d@example.com',
    customer_phone: '+91-9822334455',
    order_number: 'ORD-2026-8915',
    item_name: 'Weighted Sleep Eye Mask',
    quantity: 2,
    reason: 'Changed Mind',
    status: 'In Review',
    resolution: null,
    refund_amount: null,
    days_ago: 4.2,
    notes: [
      {
        author_name: 'Rohan Deshmukh',
        body: 'Checking whether outer hygiene seal is still intact per store return policy.',
        hours_after: 10,
      },
    ],
  },
  {
    customer_name: 'Nikhil Rao',
    customer_email: 'nikhil.rao@example.com',
    customer_phone: '+91-9886778899',
    order_number: 'ORD-2026-8916',
    item_name: 'Ergonomic Vertical Wireless Mouse',
    quantity: 1,
    reason: 'Not As Described',
    status: 'In Review',
    resolution: null,
    refund_amount: null,
    days_ago: 4.6,
    notes: [],
  },
  {
    customer_name: 'Pooja Singh',
    customer_email: 'pooja.singh@example.com',
    customer_phone: '+91-9910998877',
    order_number: 'ORD-2026-8917',
    item_name: 'Canvas Weekender Duffel Bag',
    quantity: 1,
    reason: 'Wrong Item',
    status: 'In Review',
    resolution: null,
    refund_amount: null,
    days_ago: 5.0,
    notes: [
      {
        author_name: 'Priya Nair',
        body: 'Navy ordered, charcoal delivered. Pickup courier slot requested.',
        hours_after: 12,
      },
    ],
  },

  // --- APPROVED (7) ---
  {
    customer_name: 'Raghav Khanna',
    customer_email: 'raghav.khanna@example.com',
    customer_phone: '+91-9811223344',
    order_number: 'ORD-2026-8851',
    item_name: 'Orthopedic Gel Seat Cushion',
    quantity: 1,
    reason: 'Damaged',
    status: 'Approved',
    resolution: 'Refund',
    refund_amount: 1499.00,
    days_ago: 5.5,
    notes: [
      {
        author_name: 'Ananya Rao',
        body: 'Stitching split verified from photos.',
        hours_after: 5,
      },
      {
        author_name: 'Ananya Rao',
        body: 'Approved full refund of 1499.00. Waiting on finance batch confirmation.',
        hours_after: 20,
      },
    ],
  },
  {
    customer_name: 'Aditi Saxena',
    customer_email: 'aditi.saxena@example.com',
    customer_phone: '+91-9823445566',
    order_number: 'ORD-2026-8852',
    item_name: 'Activewear Compression Leggings - S',
    quantity: 1,
    reason: 'Size Issue',
    status: 'Approved',
    resolution: 'Replacement',
    refund_amount: null,
    days_ago: 6.0,
    notes: [
      {
        author_name: 'Priya Nair',
        body: 'Approved exchange for size M. Replacement shipment queued.',
        hours_after: 14,
      },
    ],
  },
  {
    customer_name: 'Harshvardhan Nair',
    customer_email: 'harsh.nair@example.com',
    customer_phone: '+91-9740556611',
    order_number: 'ORD-2026-8853',
    item_name: 'Noise-Isolating Silicone Earplugs',
    quantity: 2,
    reason: 'Changed Mind',
    status: 'Approved',
    resolution: 'Store Credit',
    refund_amount: null,
    days_ago: 6.4,
    notes: [
      {
        author_name: 'Rohan Deshmukh',
        body: 'Unopened boxes returned to hub. Customer opted for instant store credit.',
        hours_after: 22,
      },
    ],
  },
  {
    customer_name: 'Kriti Agarwal',
    customer_email: 'kriti.agarwal@example.com',
    customer_phone: '+91-9871223399',
    order_number: 'ORD-2026-8854',
    item_name: 'Stainless Steel French Press 1L',
    quantity: 1,
    reason: 'Wrong Item',
    status: 'Approved',
    resolution: 'Replacement',
    refund_amount: null,
    days_ago: 7.0,
    notes: [
      {
        author_name: 'Priya Nair',
        body: 'Received 600ml model instead of 1L. Approved immediate replacement dispatch.',
        hours_after: 9,
      },
    ],
  },
  {
    customer_name: 'Manish Tiwari',
    customer_email: 'manish.t@example.com',
    customer_phone: '+91-9935112200',
    order_number: 'ORD-2026-8855',
    item_name: 'Foldable Aluminum Laptop Stand',
    quantity: 1,
    reason: 'Not As Described',
    status: 'Approved',
    resolution: 'Refund',
    refund_amount: 1249.50,
    days_ago: 7.5,
    notes: [
      {
        author_name: 'Ananya Rao',
        body: 'Stand does not support 16-inch laptops as advertised. Approved full refund.',
        hours_after: 16,
      },
    ],
  },
  {
    customer_name: 'Shruti Hegde',
    customer_email: 'shruti.hegde@example.com',
    customer_phone: '+91-9845998811',
    order_number: 'ORD-2026-8856',
    item_name: 'Acupressure Mat & Pillow Set',
    quantity: 1,
    reason: 'Damaged',
    status: 'Approved',
    resolution: 'Refund',
    refund_amount: 1899.00,
    days_ago: 8.0,
    notes: [],
  },
  {
    customer_name: 'Pranav Gokhale',
    customer_email: 'pranav.g@example.com',
    customer_phone: '+91-9820776655',
    order_number: 'ORD-2026-8857',
    item_name: 'Minimalist Ceramic Planter Set',
    quantity: 1,
    reason: 'Changed Mind',
    status: 'Approved',
    resolution: 'Store Credit',
    refund_amount: null,
    days_ago: 8.6,
    notes: [
      {
        author_name: 'Rohan Deshmukh',
        body: 'Returned in original foam insert. Store credit voucher queued.',
        hours_after: 24,
      },
    ],
  },

  // --- REJECTED (7) ---
  {
    customer_name: 'Kabir Verma',
    customer_email: 'kabir.verma@example.com',
    customer_phone: '+91-9900123456',
    order_number: 'ORD-2026-8812',
    item_name: 'AeroMesh Running Shoes - UK 9',
    quantity: 1,
    reason: 'Size Issue',
    status: 'Rejected',
    resolution: null,
    refund_amount: null,
    days_ago: 14.0,
    notes: [
      {
        author_name: 'Priya Nair',
        body: 'Initially rejected because carrier portal showed delivery 19 days prior (outside 14-day window).',
        hours_after: 6,
      },
      {
        author_name: 'Priya Nair',
        body: 'Advised customer to attach courier POD if actual delivery happened later.',
        hours_after: 12,
      },
    ],
  },
  {
    customer_name: 'Deepak Choudhary',
    customer_email: 'deepak.c@example.com',
    customer_phone: '+91-9829001122',
    order_number: 'ORD-2026-8801',
    item_name: 'Waterproof Laptop Sleeve 15-inch',
    quantity: 1,
    reason: 'Changed Mind',
    status: 'Rejected',
    resolution: null,
    refund_amount: null,
    days_ago: 9.2,
    notes: [
      {
        author_name: 'Rohan Deshmukh',
        body: 'Rejected: item returned with heavy scuffs and missing tags.',
        hours_after: 15,
      },
    ],
  },
  {
    customer_name: 'Farah Siddiqui',
    customer_email: 'farah.s@example.com',
    customer_phone: '+91-9818776644',
    order_number: 'ORD-2026-8802',
    item_name: 'Essential Oil Ultrasonic Diffuser',
    quantity: 1,
    reason: 'Damaged',
    status: 'Rejected',
    resolution: null,
    refund_amount: null,
    days_ago: 10.0,
    notes: [
      {
        author_name: 'Ananya Rao',
        body: 'Inspection confirmed water damage inside power port caused by overfilling past max line.',
        hours_after: 18,
      },
    ],
  },
  {
    customer_name: 'Gaurav Bansal',
    customer_email: 'gaurav.b@example.com',
    customer_phone: '+91-9810334455',
    order_number: 'ORD-2026-8803',
    item_name: 'Non-Slip Cork Yoga Mat (6mm)',
    quantity: 1,
    reason: 'Not As Described',
    status: 'Rejected',
    resolution: null,
    refund_amount: null,
    days_ago: 10.8,
    notes: [
      {
        author_name: 'Priya Nair',
        body: 'Measured thickness is 6.0mm as specified; request filed 40 days post-delivery.',
        hours_after: 11,
      },
    ],
  },
  {
    customer_name: 'Lavanya Subramanian',
    customer_email: 'lavanya.s@example.com',
    customer_phone: '+91-9840223311',
    order_number: 'ORD-2026-8804',
    item_name: 'Matte Black Desk Organizer Tray',
    quantity: 1,
    reason: 'Wrong Item',
    status: 'Rejected',
    resolution: null,
    refund_amount: null,
    days_ago: 11.5,
    notes: [
      {
        author_name: 'Rohan Deshmukh',
        body: 'Confirmed SKU matches invoice order line. Customer accidentally ordered Matte Black instead of Walnut.',
        hours_after: 9,
      },
    ],
  },
  {
    customer_name: 'Varun Kapoor',
    customer_email: 'varun.kapoor@example.com',
    customer_phone: null,
    order_number: 'ORD-2026-8805',
    item_name: 'Custom Monogrammed Travel Wallet',
    quantity: 1,
    reason: 'Changed Mind',
    status: 'Rejected',
    resolution: null,
    refund_amount: null,
    days_ago: 12.1,
    notes: [
      {
        author_name: 'Ananya Rao',
        body: 'Personalized items are final sale unless defective.',
        hours_after: 7,
      },
    ],
  },
  {
    customer_name: 'Sneha Nambiar',
    customer_email: 'sneha.n@example.com',
    customer_phone: '+91-9895112233',
    order_number: 'ORD-2026-8806',
    item_name: 'Thermal Merino Hiking Socks (Pack of 3)',
    quantity: 1,
    reason: 'Size Issue',
    status: 'Rejected',
    resolution: null,
    refund_amount: null,
    days_ago: 12.8,
    notes: [],
  },

  // --- COMPLETED (7) ---
  {
    customer_name: 'Aakash Mehta',
    customer_email: 'aakash.mehta@example.com',
    customer_phone: '+91-9820445511',
    order_number: 'ORD-2026-8701',
    item_name: 'Dual-Density Footrest Wedge',
    quantity: 1,
    reason: 'Damaged',
    status: 'Completed',
    resolution: 'Refund',
    refund_amount: 1199.00,
    days_ago: 13.5,
    notes: [
      {
        author_name: 'Priya Nair',
        body: 'Zipper arrived jammed. Approved full refund.',
        hours_after: 8,
      },
      {
        author_name: 'Priya Nair',
        body: 'Refund UTR #RFN984512 settled to customer UPI. Closed out.',
        hours_after: 40,
      },
    ],
  },
  {
    customer_name: 'Divya Krishnan',
    customer_email: 'divya.k@example.com',
    customer_phone: '+91-9845667788',
    order_number: 'ORD-2026-8702',
    item_name: 'Blue-Light Blocking Reading Glasses',
    quantity: 1,
    reason: 'Wrong Item',
    status: 'Completed',
    resolution: 'Replacement',
    refund_amount: null,
    days_ago: 14.3,
    notes: [
      {
        author_name: 'Rohan Deshmukh',
        body: 'Replacement frame delivered via BlueDart AWB #BD774829. Customer confirmed receipt.',
        hours_after: 52,
      },
    ],
  },
  {
    customer_name: 'Saurabh Mishra',
    customer_email: 'saurabh.m@example.com',
    customer_phone: '+91-9794556622',
    order_number: 'ORD-2026-8703',
    item_name: 'Breathable Mesh Office Slippers - UK 10',
    quantity: 1,
    reason: 'Size Issue',
    status: 'Completed',
    resolution: 'Replacement',
    refund_amount: null,
    days_ago: 15.0,
    notes: [
      {
        author_name: 'Ananya Rao',
        body: 'Swapped UK 10 for UK 11. Exchange delivered and marked completed.',
        hours_after: 48,
      },
    ],
  },
  {
    customer_name: 'Anjali Bose',
    customer_email: 'anjali.bose@example.com',
    customer_phone: '+91-9831998822',
    order_number: 'ORD-2026-8704',
    item_name: 'Smart Digital Kitchen Scale',
    quantity: 1,
    reason: 'Not As Described',
    status: 'Completed',
    resolution: 'Refund',
    refund_amount: 849.00,
    days_ago: 15.8,
    notes: [
      {
        author_name: 'Priya Nair',
        body: 'LCD backlight missing on batch #2026-B. Refund issued and catalog listing corrected.',
        hours_after: 36,
      },
    ],
  },
  {
    customer_name: 'Karanbir Gill',
    customer_email: 'karanbir.gill@example.com',
    customer_phone: '+91-9814009988',
    order_number: 'ORD-2026-8705',
    item_name: 'Minimalist Bamboo Monitor Riser',
    quantity: 1,
    reason: 'Changed Mind',
    status: 'Completed',
    resolution: 'Store Credit',
    refund_amount: null,
    days_ago: 16.5,
    notes: [
      {
        author_name: 'Rohan Deshmukh',
        body: 'Store credit coupon SC-44210 issued and redeemed on a new desk mat order.',
        hours_after: 44,
      },
    ],
  },
  {
    customer_name: 'Bhavna Tiwari',
    customer_email: 'bhavna.tiwari@example.com',
    customer_phone: '+91-9826113355',
    order_number: 'ORD-2026-8706',
    item_name: 'Vacuum Insulated Water Bottle 1L',
    quantity: 2,
    reason: 'Wrong Item',
    status: 'Completed',
    resolution: 'Refund',
    refund_amount: 1598.00,
    days_ago: 17.2,
    notes: [
      {
        author_name: 'Ananya Rao',
        body: 'Replacement color out of stock; customer requested full refund. Completed.',
        hours_after: 30,
      },
    ],
  },
  {
    customer_name: 'Yashwant Rao',
    customer_email: 'yashwant.rao@example.com',
    customer_phone: '+91-9849001199',
    order_number: 'ORD-2026-8707',
    item_name: 'Wireless Charging Valet Tray',
    quantity: 1,
    reason: 'Not As Described',
    status: 'Completed',
    resolution: 'Store Credit',
    refund_amount: null,
    days_ago: 18.0,
    notes: [],
  },
];

async function seed() {
  const forceReset = process.argv.includes('--force');
  const client = await pool.connect();

  try {
    if (!forceReset) {
      const { rows } = await client.query('SELECT COUNT(*)::int AS count FROM return_requests');
      if (rows[0].count > 0) {
        console.log(
          `Database already contains ${rows[0].count} return requests. Skipping seed. Pass --force to wipe and re-seed.`
        );
        return;
      }
    }

    await client.query('BEGIN');

    if (forceReset) {
      await client.query('TRUNCATE TABLE request_notes, return_requests');
      await client.query('ALTER SEQUENCE return_ref_seq RESTART WITH 1001');
      console.log('Cleared existing return requests and reset reference sequence.');
    }

    const nowMs = Date.now();
    let totalNotes = 0;

    for (const item of SEED_REQUESTS) {
      const createdAt = new Date(nowMs - item.days_ago * 24 * 60 * 60 * 1000);
      const lastNoteHours =
        item.notes.length > 0 ? item.notes[item.notes.length - 1].hours_after : 0;
      const updatedAt = new Date(
        Math.min(nowMs, createdAt.getTime() + lastNoteHours * 60 * 60 * 1000)
      );

      const { rows } = await client.query(
        `
        INSERT INTO return_requests (
          customer_name,
          customer_email,
          customer_phone,
          order_number,
          item_name,
          quantity,
          reason,
          status,
          resolution,
          refund_amount,
          created_at,
          updated_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING id
        `,
        [
          item.customer_name,
          item.customer_email,
          item.customer_phone,
          item.order_number,
          item.item_name,
          item.quantity,
          item.reason,
          item.status,
          item.resolution,
          item.refund_amount,
          createdAt,
          updatedAt,
        ]
      );

      const requestId = rows[0].id;

      for (const note of item.notes) {
        const noteCreatedAt = new Date(
          Math.min(nowMs, createdAt.getTime() + note.hours_after * 60 * 60 * 1000)
        );
        await client.query(
          `
          INSERT INTO request_notes (request_id, author_name, body, created_at)
          VALUES ($1, $2, $3, $4)
          `,
          [requestId, note.author_name, note.body, noteCreatedAt]
        );
        totalNotes += 1;
      }
    }

    await client.query('COMMIT');
    console.log(
      `Seeded ${SEED_REQUESTS.length} return requests and ${totalNotes} notes successfully.`
    );
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});