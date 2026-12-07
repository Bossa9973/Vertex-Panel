export type CosmosViewId =
  | 'home'
  | 'vps'
  | 'dedicated'
  | 'colocation'
  | 'website-hosting'
  | 'network'
  | 'blog'
  | 'knowledgebase'
  | 'contact-us'
  | 'careers'
  | 'terms-of-service'
  | 'privacy-policy'

export interface ServicePageMeta {
  id: 'vps' | 'dedicated' | 'colocation' | 'website-hosting'
  line1: string
  line2: string
  subtitle: string
  features: { title: string; description: string }[]
  aboutTitle: string
  aboutBody: string
  ctaTitle: string
  ctaSubtitle: string
}

export const SERVICE_PAGES: Record<ServicePageMeta['id'], ServicePageMeta> = {
  vps: {
    id: 'vps',
    line1: 'Flexible and Powerful',
    line2: 'Virtual Private Servers',
    subtitle: 'Experience the perfect balance of performance, control, and scalability with our VPS solutions.',
    features: [
      { title: 'High-Performance SSD Storage', description: 'Lightning-fast SSD storage for quick data access and improved application performance.' },
      { title: 'Enhanced Security', description: 'Advanced firewalls and DDoS protection to keep your virtual server safe and secure.' },
      { title: 'Instant Scalability', description: 'Easily upgrade your resources on-demand to meet your growing business needs.' },
      { title: 'Full Root Access', description: 'Complete control over your VPS environment for maximum flexibility and customization.' },
      { title: 'Choice of Operating Systems', description: 'Select from a wide range of Linux distributions or Windows Server options.' },
      { title: '24/7 Expert Support', description: 'Round-the-clock assistance from our team of experienced VPS administrators.' },
    ],
    aboutTitle: 'About our VPS Solutions',
    aboutBody:
      "Our Virtual Private Server solutions offer the perfect blend of performance, flexibility, and cost-effectiveness for businesses of all sizes. With dedicated resources, full root access, and instant scalability, you can easily adapt your server environment to meet your evolving needs. Whether you're hosting websites, running applications, or managing development environments, our VPS solutions provide the power and control you need to succeed in the digital world.",
    ctaTitle: 'Need a custom VPS configuration?',
    ctaSubtitle: 'Our team can help you design a tailored VPS solution that perfectly matches your specific requirements. Contact us for a personalized consultation.',
  },
  dedicated: {
    id: 'dedicated',
    line1: 'High-Performance',
    line2: 'Dedicated Servers',
    subtitle: 'Unleash the full power of dedicated hardware with our robust and customizable server solutions.',
    features: [
      { title: 'Powerful Hardware', description: 'Top-tier processors, ample RAM, and fast SSD storage for optimal performance.' },
      { title: 'Enhanced Security', description: 'Advanced firewalls, DDoS protection, and regular security updates to keep your data safe.' },
      { title: 'High-Speed Network', description: 'Low-latency, high-bandwidth connections for seamless data transfer and communication.' },
      { title: 'Full Root Access', description: 'Complete control over your server environment for maximum flexibility and customization.' },
      { title: 'Scalable Resources', description: 'Easily upgrade your server resources as your needs grow and evolve.' },
      { title: '24/7 Expert Support', description: 'Round-the-clock assistance from our team of experienced server administrators.' },
    ],
    aboutTitle: 'About our Dedicated Solutions',
    aboutBody:
      'Bare-metal dedicated servers give your workloads uncontended access to enterprise CPUs, ECC memory, and NVMe storage arrays. Ideal for high-traffic applications, game clusters, and latency-sensitive infrastructure.',
    ctaTitle: 'Need a custom Dedicated configuration?',
    ctaSubtitle: 'Our infrastructure architects can provision custom hardware builds, private VLANs, and multi-region BGP deployments.',
  },
  colocation: {
    id: 'colocation',
    line1: 'Secure and Reliable',
    line2: 'Colocation Services',
    subtitle: 'House your hardware in our cutting-edge data centre with 24/7 support and robust infrastructure.',
    features: [
      { title: 'State-of-the-Art Facility', description: 'Secure, modern data centre with redundant systems for maximum uptime.' },
      { title: 'Reliable Power', description: 'N+1 power redundancy with UPS and backup generators for uninterrupted operation.' },
      { title: 'High-Speed Connectivity', description: 'Multiple tier-1 network providers for low-latency, high-bandwidth connections.' },
      { title: 'Advanced Cooling', description: 'Efficient cooling systems to maintain optimal operating temperatures for your hardware.' },
      { title: '24/7 Physical Security', description: 'Round-the-clock surveillance, biometric access controls, and on-site security personnel.' },
      { title: 'Remote Hands Support', description: 'Skilled technicians available for on-site assistance and hardware management.' },
    ],
    aboutTitle: 'About our Colocation Facilities',
    aboutBody:
      'Deploy your own servers and networking gear into Tier III+ facilities equipped with redundant A+B power feeds, precision cooling, and direct cross-connects to leading global carriers.',
    ctaTitle: 'Need a custom rack or cage deployment?',
    ctaSubtitle: 'Speak with our colocation team for full-rack pricing, IP transit commitments, and remote hands SLAs.',
  },
  'website-hosting': {
    id: 'website-hosting',
    line1: 'Reliable and Fast',
    line2: 'Web Hosting',
    subtitle: 'Host your website with confidence using our high-performance and user-friendly web hosting solutions.',
    features: [
      { title: 'High-Speed SSD Storage', description: 'Lightning-fast SSD storage for quick website loading times and improved user experience.' },
      { title: 'Enhanced Security', description: 'Free SSL certificates, malware scanning, and regular backups to keep your website safe.' },
      { title: 'One-Click Installations', description: 'Easily install popular CMS platforms like WordPress, Joomla, and Drupal with a single click.' },
      { title: '99.9% Uptime Guarantee', description: 'Ensure your website is always accessible with our reliable hosting infrastructure.' },
      { title: 'Developer-Friendly Tools', description: 'Support for PHP, Python, and Node.js, along with SSH access and Git integration.' },
      { title: '24/7 Expert Support', description: 'Round-the-clock assistance from our team of experienced hosting specialists.' },
    ],
    aboutTitle: 'About our Web Hosting Platform',
    aboutBody:
      'Designed for agencies, creators, and growing online stores, our managed web hosting pairs NVMe storage with automated SSL, daily off-site snapshots, and modern runtime support.',
    ctaTitle: 'Need help migrating your website?',
    ctaSubtitle: 'Our migration specialists transfer your files, databases, and DNS records with zero downtime.',
  },
}

export const SERVICE_FAQS = [
  {
    q: 'What is a VPS?',
    a: 'A Virtual Private Server (VPS) is a virtualized server that simulates a dedicated server within a shared hosting environment. It provides dedicated resources and greater control over your hosting environment.',
  },
  {
    q: 'How is VPS different from shared hosting?',
    a: 'Unlike shared hosting, a VPS provides dedicated resources (CPU, RAM, storage) that are not shared with other users. This results in better performance, security, and customization options.',
  },
  {
    q: 'How do I manage my VPS?',
    a: 'You can manage your VPS through SSH access or a control panel like cPanel or Plesk. We provide full root access, allowing you to install any software or make configuration changes as needed.',
  },
  {
    q: 'Are backups included with VPS hosting?',
    a: 'Yes, we provide automated daily backups for all our VPS plans. You can also create manual backups or set up your own backup schedule for additional peace of mind.',
  },
  {
    q: 'Can I upgrade my VPS plan?',
    a: 'Absolutely! You can easily upgrade your VPS plan at any time through our client area. The upgrade process is seamless and typically completed within minutes.',
  },
  {
    q: 'How secure is my VPS?',
    a: 'Your VPS is secured with firewalls, regular updates, and monitoring to protect against threats. You can also implement additional security measures as needed.',
  },
  {
    q: 'What affects the performance of my VPS?',
    a: 'Performance can be affected by the resources allocated to your VPS, the applications you run, and the overall server load. Optimising your applications can enhance performance.',
  },
  {
    q: 'What support is available for my VPS?',
    a: 'We offer 24/7 support for all VPS customers. You can reach out via live chat, email, or support tickets for assistance with any issues.',
  },
  {
    q: 'Can I install my own software on the VPS?',
    a: 'Yes, you have full root access to your VPS, allowing you to install any software you need for your projects.',
  },
  {
    q: 'What resources are included with my VPS plan?',
    a: 'Each VPS plan includes a specific amount of CPU, RAM, and storage. You can choose a plan that fits your resource requirements.',
  },
]

export const KNOWLEDGEBASE_ARTICLES = [
  {
    category: 'Getting Started',
    title: 'How to Set Up Your Hosting Account',
    excerpt: 'A step-by-step guide to setting up your hosting account and getting started with your website.',
    body: 'Once your order is provisioned, sign in to the control panel using the credentials emailed to you. Point your domain nameservers or A-record to the IP displayed on your server overview, then issue a free SSL certificate with one click.',
  },
  {
    category: 'Troubleshooting',
    title: 'Troubleshooting Common Hosting Issues',
    excerpt: 'Learn how to resolve common hosting problems and keep your website running smoothly.',
    body: 'Check DNS propagation, inspect service logs inside the console tab, and verify your firewall allows inbound traffic on ports 80 and 443. If CPU or RAM spikes occur, review active processes via top/htop.',
  },
  {
    category: 'Getting Started',
    title: 'Understanding Domain Names',
    excerpt: 'A comprehensive guide to domain names and how to choose the right one for your website.',
    body: 'Keep your domain short, memorable, and easy to spell. Configure DNSSEC and set appropriate TTL values before making production record updates.',
  },
  {
    category: 'SEO',
    title: 'Optimising Your Website for SEO',
    excerpt: 'Tips and techniques to improve your website’s visibility on search engines.',
    body: 'Fast TTFB, clean semantic HTML, valid canonical URLs, compressed images, and HTTPS everywhere directly improve Core Web Vitals and search rankings.',
  },
  {
    category: 'Maintenance',
    title: 'Creating Backups for Your Website',
    excerpt: 'Learn how to create and manage backups to protect your website data.',
    body: 'Enable automated daily snapshots and test a restore quarterly. Before major upgrades or database migrations, trigger a manual snapshot from the Backups tab.',
  },
  {
    category: 'Analytics',
    title: 'Using Analytics to Track Your Website Performance',
    excerpt: 'An introduction to using analytics tools to monitor and improve your website’s performance.',
    body: 'Monitor request latency, bandwidth trends, and error status codes from your dashboard to spot bottlenecks early and scale resources proactively.',
  },
  {
    category: 'WordPress',
    title: 'Hardening WordPress for Production Traffic',
    excerpt: 'Best practices for caching, PHP worker tuning, and securing WordPress deployments.',
    body: 'Enable object caching, keep plugins minimal and updated, enforce strong admin passwords, and enable rate limiting on login endpoints.',
  },
]

export const CAREERS_ROLES = [
  {
    title: 'Senior DevOps Engineer',
    summary: "We're looking for an experienced DevOps Engineer to help us build and maintain our cloud infrastructure.",
    responsibilities: [
      'Design and implement scalable cloud infrastructure',
      'Manage and optimize Kubernetes clusters',
      'Implement and maintain CI/CD pipelines',
      'Monitor system performance and reliability',
      'Collaborate with development teams on deployment strategies',
    ],
    requirements: [
      '5+ years of experience in DevOps or similar role',
      'Strong knowledge of AWS/GCP/Azure',
      'Experience with Kubernetes and Docker',
      'Proficiency in scripting languages (Python, Bash)',
      'Understanding of security best practices',
    ],
    salary: '£65,000 - £85,000',
  },
  {
    title: 'Technical Support Specialist',
    summary: 'Join our support team to help customers succeed with our hosting solutions.',
    responsibilities: [
      'Provide technical support via tickets and Discord',
      'Troubleshoot hosting-related issues',
      'Create and maintain documentation',
      'Monitor system alerts and respond to incidents',
      'Assist with server migrations and setups',
    ],
    requirements: [
      '2+ years of technical support experience',
      'Knowledge of Linux systems',
      'Understanding of web hosting technologies',
      'Excellent communication skills',
      'Ability to work in shifts',
    ],
    salary: '£30,000 - £40,000',
  },
  {
    title: 'Full Stack Developer',
    summary: 'Help us build and maintain our customer-facing applications and internal tools.',
    responsibilities: [
      'Develop new features for our hosting platform',
      'Maintain and improve existing applications',
      'Write clean, maintainable code',
      'Collaborate with the design team',
      'Participate in code reviews',
    ],
    requirements: [
      '3+ years of full stack development experience',
      'Proficiency in React and Node.js',
      'Experience with TypeScript',
      'Understanding of REST APIs',
      'Knowledge of database systems',
    ],
    salary: '£45,000 - £65,000',
  },
]
