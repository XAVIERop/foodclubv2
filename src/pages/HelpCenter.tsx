import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Search, 
  HelpCircle, 
  MessageCircle, 
  Mail, 
  Phone, 
  ShoppingBag, 
  CreditCard, 
  User, 
  Settings,
  ChevronRight,
  FileText
} from 'lucide-react';
import Header from '@/components/Header';

interface FAQItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  icon: React.ReactNode;
}

const faqCategories = [
  { id: 'orders', name: 'Orders', icon: <ShoppingBag className="w-5 h-5" /> },
  { id: 'payments', name: 'Payments', icon: <CreditCard className="w-5 h-5" /> },
  { id: 'account', name: 'Account', icon: <User className="w-5 h-5" /> },
  { id: 'technical', name: 'Technical', icon: <Settings className="w-5 h-5" /> },
  { id: 'general', name: 'General', icon: <HelpCircle className="w-5 h-5" /> },
];

const faqs: FAQItem[] = [
  {
    id: '1',
    category: 'orders',
    question: 'How do I place an order?',
    answer: 'Browse cafes, select items, add to cart, and proceed to checkout. Enter your delivery address and payment method, then confirm your order.',
    icon: <ShoppingBag className="w-4 h-4" />,
  },
  {
    id: '2',
    category: 'orders',
    question: 'How long does delivery take?',
    answer: 'Delivery time varies by cafe and location. Typically, orders are delivered within 30-60 minutes. You can track your order in real-time from the Orders page.',
    icon: <ShoppingBag className="w-4 h-4" />,
  },
  {
    id: '3',
    category: 'orders',
    question: 'Can I cancel my order?',
    answer: 'You can cancel your order within 5 minutes of placing it. After that, please contact support at +91 96258 51220. Once the order is being prepared, cancellation may not be possible.',
    icon: <ShoppingBag className="w-4 h-4" />,
  },
  {
    id: '4',
    category: 'orders',
    question: 'What if my order is wrong or missing items?',
    answer: 'Please contact support immediately at +91 96258 51220 with your order number. We will investigate and provide a refund or replacement as appropriate.',
    icon: <ShoppingBag className="w-4 h-4" />,
  },
  {
    id: '5',
    category: 'payments',
    question: 'What payment methods do you accept?',
    answer: 'We accept Cash on Delivery (COD), PhonePe, and other UPI methods. Payment options may vary by cafe.',
    icon: <CreditCard className="w-4 h-4" />,
  },
  {
    id: '6',
    category: 'payments',
    question: 'Is my payment information secure?',
    answer: 'Yes, all payments are processed through secure payment gateways. We do not store your card details or UPI PIN.',
    icon: <CreditCard className="w-4 h-4" />,
  },
  {
    id: '7',
    category: 'payments',
    question: 'How do I get a refund?',
    answer: 'Refunds are processed automatically for cancelled orders. For issues with delivered orders, please contact support at +91 96258 51220 with your order number.',
    icon: <CreditCard className="w-4 h-4" />,
  },
  {
    id: '8',
    category: 'account',
    question: 'How do I update my profile?',
    answer: 'Go to your Profile page, click Edit, update your information, and save. You can update your name, email, phone number, and delivery address.',
    icon: <User className="w-4 h-4" />,
  },
  {
    id: '9',
    category: 'account',
    question: 'How do I change my password?',
    answer: 'Go to Profile → Settings → Change Password. Enter your current password and new password, then confirm.',
    icon: <User className="w-4 h-4" />,
  },
  {
    id: '10',
    category: 'technical',
    question: 'The app is not loading properly',
    answer: 'Try refreshing the page, clearing your browser cache, or updating the app. If the issue persists, contact support at +91 96258 51220.',
    icon: <Settings className="w-4 h-4" />,
  },
  {
    id: '11',
    category: 'general',
    question: 'How do I contact support?',
    answer: 'You can call or WhatsApp us at +91 96258 51220, email us at support@mujfoodclub.in, or use the support form on this page.',
    icon: <HelpCircle className="w-4 h-4" />,
  },
  {
    id: '12',
    category: 'general',
    question: 'What are your operating hours?',
    answer: 'Food Club operates during cafe hours. Most cafes are open from 8 AM to 11 PM. Check individual cafe pages for specific hours.',
    icon: <HelpCircle className="w-4 h-4" />,
  },
];

const HelpCenter = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const navigate = useNavigate();

  const filteredFAQs = faqs.filter(faq => {
    const matchesSearch = 
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = !selectedCategory || faq.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-6xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Help Center</h1>
          <p className="text-gray-600">Find answers to common questions or contact our support team</p>
        </div>

        {/* Search Bar */}
        <div className="mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <Input
              type="text"
              placeholder="Search for help..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 text-lg"
            />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => navigate('/support')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-green-600" />
                Contact Support
              </CardTitle>
              <CardDescription>Get help from our support team</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => window.open('mailto:support@mujfoodclub.in', '_blank')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="w-5 h-5 text-blue-600" />
                Email Support
              </CardTitle>
              <CardDescription>support@mujfoodclub.in</CardDescription>
            </CardHeader>
          </Card>

          <Card className="cursor-pointer hover:shadow-lg transition-shadow" onClick={() => window.open('tel:+919625851220')}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Phone className="w-5 h-5 text-purple-600" />
                Call Support
              </CardTitle>
              <CardDescription>+91 96258 51220</CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Categories */}
        <div className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Browse by Category</h2>
          <div className="flex flex-wrap gap-3">
            <Button
              variant={selectedCategory === null ? 'default' : 'outline'}
              onClick={() => setSelectedCategory(null)}
              className="flex items-center gap-2"
            >
              <HelpCircle className="w-4 h-4" />
              All
            </Button>
            {faqCategories.map((category) => (
              <Button
                key={category.id}
                variant={selectedCategory === category.id ? 'default' : 'outline'}
                onClick={() => setSelectedCategory(category.id)}
                className="flex items-center gap-2"
              >
                {category.icon}
                {category.name}
              </Button>
            ))}
          </div>
        </div>

        {/* FAQs */}
        <div className="space-y-4">
          <h2 className="text-2xl font-semibold mb-4">
            {searchQuery ? `Search Results (${filteredFAQs.length})` : 'Frequently Asked Questions'}
          </h2>
          
          {filteredFAQs.length === 0 ? (
            <Card>
              <CardContent className="py-8 text-center">
                <p className="text-gray-500">No results found. Try a different search term or category.</p>
              </CardContent>
            </Card>
          ) : (
            filteredFAQs.map((faq) => (
              <Card key={faq.id} className="hover:shadow-md transition-shadow">
                <CardHeader>
                  <CardTitle className="flex items-start gap-3">
                    <span className="mt-1">{faq.icon}</span>
                    <span>{faq.question}</span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-600">{faq.answer}</p>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Still Need Help */}
        <Card className="mt-8 bg-green-50 border-green-200">
          <CardHeader>
            <CardTitle>Still need help?</CardTitle>
            <CardDescription>Our support team is here to assist you</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button onClick={() => window.open('tel:+919625851220')} className="flex-1">
                <Phone className="w-4 h-4 mr-2" />
                Call +91 96258 51220
              </Button>
              <Button onClick={() => navigate('/support')} variant="outline" className="flex-1">
                <MessageCircle className="w-4 h-4 mr-2" />
                Contact Support
              </Button>
              <Button 
                variant="outline" 
                onClick={() => window.open('mailto:support@mujfoodclub.in', '_blank')}
                className="flex-1"
              >
                <Mail className="w-4 h-4 mr-2" />
                Email Us
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default HelpCenter;









