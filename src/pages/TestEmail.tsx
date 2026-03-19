import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { emailService } from '@/services/emailService';
import { toast } from 'sonner';

/**
 * Test page for email service
 * Access at /test-email (add route in App.tsx)
 */
export default function TestEmail() {
  const [testEmail, setTestEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleSendTestEmail = async () => {
    if (!testEmail) {
      toast.error('Please enter an email address');
      return;
    }

    setLoading(true);
    setResult(null);

    try {
      const emailResult = await emailService.sendEmail({
        to: testEmail,
        subject: 'Test Email from Food Club',
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
            <h1 style="color: #ff6b35;">🎉 Email Service Test</h1>
            <p>If you're reading this, the email service is working correctly!</p>
            <div style="background: #f8f9fa; padding: 15px; border-radius: 5px; margin: 20px 0;">
              <p><strong>Service:</strong> Brevo API</p>
              <p><strong>Time:</strong> ${new Date().toLocaleString()}</p>
              <p><strong>Status:</strong> ✅ Working</p>
            </div>
            <p>This is a test email to verify the email service integration.</p>
            <p style="color: #666; font-size: 14px; margin-top: 30px;">
              Food Club - Manipal University Jaipur
            </p>
          </div>
        `,
        tags: ['test', 'email-service']
      });

      setResult(emailResult);

      if (emailResult.success) {
        toast.success('Test email sent successfully! Check your inbox.');
      } else {
        toast.error(`Failed to send email: ${emailResult.error}`);
      }
    } catch (error: any) {
      setResult({
        success: false,
        error: error.message || 'Unknown error'
      });
      toast.error(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      <Card>
        <CardHeader>
          <CardTitle>📧 Email Service Test</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">
              Test Email Address
            </label>
            <Input
              type="email"
              placeholder="your-email@example.com"
              value={testEmail}
              onChange={(e) => setTestEmail(e.target.value)}
              disabled={loading}
            />
            <p className="text-xs text-gray-500 mt-1">
              Enter your email address to receive a test email
            </p>
          </div>

          <Button
            onClick={handleSendTestEmail}
            disabled={loading || !testEmail}
            className="w-full"
          >
            {loading ? 'Sending...' : 'Send Test Email'}
          </Button>

          {result && (
            <div className={`p-4 rounded-lg ${
              result.success 
                ? 'bg-green-50 border border-green-200' 
                : 'bg-red-50 border border-red-200'
            }`}>
              <h3 className="font-semibold mb-2">
                {result.success ? '✅ Success' : '❌ Error'}
              </h3>
              <pre className="text-xs overflow-auto">
                {JSON.stringify(result, null, 2)}
              </pre>
            </div>
          )}

          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h4 className="font-semibold mb-2">What this tests:</h4>
            <ul className="text-sm space-y-1 list-disc list-inside">
              <li>Brevo API key is valid</li>
              <li>Email service can send emails</li>
              <li>Email templates work</li>
              <li>Error handling works</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

