import os
import sys
from flask import Flask, send_from_directory, send_file
from flask_cors import CORS

# Add backend to path
sys.path.append('./backend')

# Import the backend app
try:
    from backend.app_ml import app as backend_app
    print("✓ Backend app imported successfully")
except ImportError as e:
    print(f"❌ Failed to import backend app: {e}")
    # Create a minimal backend app if import fails
    backend_app = Flask(__name__)
    
    @backend_app.route('/health')
    def health():
        return {'status': 'Backend not available', 'error': str(e)}

# Create main app
app = Flask(__name__, static_folder='backend/static')
CORS(app)

# Register backend routes (they already have /api prefix)
for rule in backend_app.url_map.iter_rules():
    endpoint = rule.endpoint
    view_func = backend_app.view_functions[endpoint]
    # Use backend routes as-is since they already have /api prefix
    if not endpoint.startswith('static'):
        # Get methods from the rule, excluding OPTIONS which is added by CORS
        methods = [method for method in rule.methods if method != 'OPTIONS']
        print(f"Registering route: {rule.rule} with methods: {methods}")
        app.add_url_rule(
            rule.rule, 
            endpoint=f'api_{endpoint}', 
            view_func=view_func, 
            methods=methods
        )

# Health check endpoint
@app.route('/health')
def health_check():
    return {'status': 'OK', 'service': 'Hypernasality Assessment System'}

# Serve frontend
@app.route('/')
def serve_frontend():
    try:
        return send_file('backend/static/index.html')
    except FileNotFoundError:
        return '''
        <h1>Hypernasality Assessment System</h1>
        <p>Frontend files not found. The application is starting up...</p>
        <p>Available endpoints:</p>
        <ul>
            <li><a href="/health">Health Check</a></li>
            <li><a href="/api/health">Backend Health</a></li>
        </ul>
        '''

@app.route('/<path:path>')
def serve_static(path):
    try:
        # Try to serve static files first
        return send_from_directory('backend/static', path)
    except FileNotFoundError:
        # For SPA routing, return index.html for unknown routes
        try:
            return send_file('backend/static/index.html')
        except FileNotFoundError:
            return f'File not found: {path}', 404

if __name__ == '__main__':
    port = int(os.environ.get('PORT', 7860))
    host = os.environ.get('HOST', '0.0.0.0')
    debug = os.environ.get('DEBUG', 'False').lower() == 'true'
    
    print(f"🚀 Starting Hypernasality Assessment System on {host}:{port}")
    print(f"📁 Static folder: {app.static_folder}")
    print(f"🔧 Debug mode: {debug}")
    
    app.run(host=host, port=port, debug=debug)
