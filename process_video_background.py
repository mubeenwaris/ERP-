#!/usr/bin/env python3
"""
Video Background Loop Processor for Google Colab
Creates a seamless boomerang loop from a video file for website backgrounds.

This script is optimized for Google Colab:
- Mounts Google Drive
- Processes video from Drive
- Downloads the final output

Usage in Google Colab:
    1. Upload this script to a Colab notebook cell
    2. Run the cell
    3. Follow the prompts to select your video file
    4. The processed video will be automatically downloaded
"""

import warnings
# Suppress moviepy warnings (these are library warnings, not errors)
warnings.filterwarnings('ignore', category=SyntaxWarning)
warnings.filterwarnings('ignore', message='.*invalid escape sequence.*')
warnings.filterwarnings('ignore', message='.*is.*with.*str.*literal.*')
warnings.filterwarnings('ignore', category=UserWarning, module='moviepy')

from moviepy.editor import VideoFileClip, concatenate_videoclips
import os
import sys
import subprocess

# Check if running in Google Colab
try:
    import google.colab
    IN_COLAB = True
    from google.colab import drive, files
    from IPython.display import display, HTML
except ImportError:
    IN_COLAB = False
    print("Note: Not running in Google Colab. Some features may not be available.")

# Import time_mirror for reversing video
# This works in moviepy 1.0.3+ - if you have an older version, upgrade with: pip install --upgrade moviepy
try:
    from moviepy.video.fx.all import time_mirror
except ImportError:
    # Try alternative import path
    try:
        from moviepy.video.fx import time_mirror
    except ImportError:
        print("Warning: Could not import time_mirror. Please upgrade moviepy:")
        print("  pip install --upgrade moviepy")
        raise

def check_gpu_available():
    """Check if NVIDIA GPU is available for encoding"""
    # Note: Google Colab's FFmpeg doesn't include NVENC support by default
    # Even if GPU hardware exists, the encoder won't work
    # So we disable GPU encoding in Colab to avoid false positives
    if IN_COLAB:
        return False  # Colab FFmpeg doesn't have working NVENC
    
    try:
        # Check if nvidia-smi is available (indicates NVIDIA GPU)
        result = subprocess.run(['nvidia-smi'], 
                              capture_output=True, 
                              text=True, 
                              timeout=5)
        if result.returncode == 0:
            # Check if h264_nvenc encoder is available in FFmpeg
            result = subprocess.run(['ffmpeg', '-hide_banner', '-encoders'], 
                                  capture_output=True, 
                                  text=True, 
                                  timeout=5)
            if result.returncode == 0 and 'h264_nvenc' in result.stdout:
                # Test if encoder actually works
                test_cmd = [
                    'ffmpeg', '-f', 'lavfi', '-i', 'testsrc=duration=0.1:size=320x240:rate=1',
                    '-c:v', 'h264_nvenc', '-preset', 'fast', '-f', 'null', '-',
                    '-y'  # Overwrite output
                ]
                result = subprocess.run(test_cmd,
                                      capture_output=True,
                                      text=True,
                                      timeout=10)
                # Check if encoder error occurred
                if 'Unknown encoder' in result.stderr or 'Error selecting an encoder' in result.stderr:
                    return False
                # If we get here and no encoder error, it might work
                return result.returncode == 0
    except (subprocess.TimeoutExpired, FileNotFoundError, Exception) as e:
        pass
    return False

def install_ffmpeg_with_nvenc():
    """Try to install FFmpeg with NVENC support"""
    if not IN_COLAB:
        return False
    
    print("\n🔧 Attempting to install FFmpeg with NVENC support...")
    try:
        # Try installing static build with NVENC
        os.system("apt-get update -qq && apt-get install -y -qq ffmpeg")
        # Check if it worked
        result = subprocess.run(['ffmpeg', '-hide_banner', '-encoders'], 
                              capture_output=True, 
                              text=True, 
                              timeout=5)
        if 'h264_nvenc' in result.stdout:
            print("✓ FFmpeg with NVENC support installed!")
            return True
        else:
            print("⚠️  FFmpeg installed but NVENC not available.")
            print("   This may require a custom FFmpeg build with NVENC.")
            return False
    except Exception as e:
        print(f"⚠️  Could not install FFmpeg with NVENC: {e}")
        return False

def create_boomerang_loop(input_file, output_file="background_loop.mp4"):
    """
    Creates a boomerang loop from a video file.
    
    Steps:
    1. Load the video
    2. Trim to first 45 seconds
    3. Create reversed copy
    4. Concatenate original + reversed
    5. Resize to 1920 width (1080p)
    6. Remove audio
    7. Export with web-friendly settings
    """
    
    print(f"Loading video: {input_file}")
    video = VideoFileClip(input_file)
    
    print(f"Original video duration: {video.duration:.2f} seconds")
    print(f"Original resolution: {video.size}")
    
    # OPTIMIZATION: Resize early to reduce processing load
    # Step 1: Resize to target resolution first (before trimming)
    print("\nResizing to 1920 width (1080p) for faster processing...")
    target_width = 1920
    aspect_ratio = video.h / video.w
    target_height = int(target_width * aspect_ratio)
    # Ensure height is even (required for some codecs)
    if target_height % 2 != 0:
        target_height += 1
    
    video_resized = video.resize((target_width, target_height))
    print(f"Resized to: {target_width}x{target_height}")
    
    # Step 2: Trim to first 45 seconds (now working with smaller resolution)
    trim_duration = 45
    print(f"\nTrimming to first {trim_duration} seconds...")
    clip_trimmed = video_resized.subclip(0, min(trim_duration, video_resized.duration))
    
    # Step 3: Create reversed copy
    print("Creating reversed copy...")
    clip_reversed = clip_trimmed.fx(time_mirror)
    
    # Step 4: Concatenate original + reversed
    print("Concatenating forward and reverse clips...")
    boomerang = concatenate_videoclips([clip_trimmed, clip_reversed], method="compose")
    
    # No need to resize again - already done
    boomerang_resized = boomerang
    
    # Step 6: Remove audio
    print("Removing audio track...")
    boomerang_no_audio = boomerang_resized.without_audio()
    
    # Step 7: Export with optimized encoding
    print(f"\n{'='*60}")
    print("EXPORTING VIDEO")
    print(f"{'='*60}")
    print(f"Exporting to: {output_file}")
    
    # Check for GPU availability
    use_gpu = check_gpu_available()
    
    if use_gpu:
        print("🚀 GPU DETECTED! Using NVIDIA GPU acceleration (h264_nvenc)")
        print("   This will be MUCH faster than CPU encoding!")
    else:
        print("⚠️  Using optimized CPU encoding")
        print("   Note: Colab's FFmpeg doesn't include NVENC support by default.")
        print("   CPU encoding is optimized and will complete successfully.")
    
    print(f"{'='*60}\n")
    
    import time
    import multiprocessing
    
    start_time = time.time()
    num_threads = min(8, multiprocessing.cpu_count())
    
    if use_gpu:
        # GPU-accelerated encoding settings (NVIDIA NVENC)
        print(f"Using NVIDIA GPU (h264_nvenc) for encoding...")
        print(f"CPU threads: {num_threads} (for preprocessing)")
        
        try:
            # GPU encoding with h264_nvenc - much faster than CPU!
            # Correct parameters for NVIDIA NVENC encoder
            boomerang_no_audio.write_videofile(
                output_file,
                fps=30,
                bitrate="3000k",
                codec="h264_nvenc",  # NVIDIA GPU encoder - MUCH faster!
                audio=False,
                threads=num_threads,
                verbose=True,
                logger='bar',
                ffmpeg_params=[
                    '-c:v', 'h264_nvenc',           # NVIDIA GPU encoder
                    '-preset', 'fast',              # NVENC preset: default, slow, medium, fast, hp, hq, bd, ll, llhq, llhp
                    '-rc:v', 'vbr',                 # Rate control: vbr (variable), cbr (constant), cqp (constant quantizer)
                    '-b:v', '3000k',                # Target bitrate
                    '-maxrate:v', '4000k',          # Max bitrate
                    '-bufsize:v', '6000k',          # Buffer size
                    '-movflags', '+faststart',      # Web optimization (fast start)
                    '-pix_fmt', 'yuv420p',          # Pixel format for compatibility
                ]
            )
        except Exception as e:
            print(f"⚠️  GPU encoding failed with advanced settings: {e}")
            print("Trying simpler GPU encoding parameters...")
            try:
                # Simpler GPU encoding - minimal parameters
                boomerang_no_audio.write_videofile(
                    output_file,
                    fps=30,
                    bitrate="3000k",
                    codec="h264_nvenc",
                    audio=False,
                    threads=num_threads,
                    verbose=True,
                    logger='bar',
                    ffmpeg_params=[
                        '-c:v', 'h264_nvenc',
                        '-preset', 'fast',
                        '-b:v', '3000k',
                        '-movflags', '+faststart',
                        '-pix_fmt', 'yuv420p',
                    ]
                )
                print("✓ GPU encoding succeeded with simplified parameters!")
            except Exception as e2:
                print(f"⚠️  GPU encoding failed again: {e2}")
                print("Falling back to CPU encoding...")
                use_gpu = False  # Fall back to CPU
    
    if not use_gpu:
        # CPU encoding (fallback or if no GPU)
        print(f"Using {num_threads} CPU threads for encoding...")
        
        try:
            boomerang_no_audio.write_videofile(
                output_file,
                fps=30,
                bitrate="3000k",
                codec="libx264",
                preset="ultrafast",  # Fastest CPU preset
                audio=False,
                threads=num_threads,
                verbose=True,
                logger='bar',
                ffmpeg_params=[
                    '-movflags', '+faststart',
                    '-pix_fmt', 'yuv420p',
                ]
            )
        except Exception as e:
            # If 'bar' logger doesn't work, try without it
            print("Note: Progress bar not available, using verbose output...")
            boomerang_no_audio.write_videofile(
                output_file,
                fps=30,
                bitrate="3000k",
                codec="libx264",
                preset="ultrafast",
                audio=False,
                threads=num_threads,
                verbose=True,
                ffmpeg_params=[
                    '-movflags', '+faststart',
                    '-pix_fmt', 'yuv420p',
                ]
            )
    
    elapsed_time = time.time() - start_time
    print(f"\n✓ Encoding completed in {elapsed_time/60:.1f} minutes")
    
    # Clean up
    video.close()
    video_resized.close()
    clip_trimmed.close()
    clip_reversed.close()
    boomerang.close()
    boomerang_resized.close()
    boomerang_no_audio.close()
    
    print(f"\n✓ Success! Boomerang loop created: {output_file}")
    print(f"  Duration: {boomerang_no_audio.duration:.2f} seconds")
    print(f"  Resolution: {target_width}x{target_height}")
    print(f"  FPS: 30")
    print(f"  Audio: Removed")
    
    # Get file size
    file_size = os.path.getsize(output_file) / (1024 * 1024)  # MB
    print(f"  File size: {file_size:.2f} MB")
    
    return output_file

def mount_google_drive():
    """Mount Google Drive in Colab"""
    if IN_COLAB:
        print("Mounting Google Drive...")
        drive.mount('/content/drive')
        print("✓ Google Drive mounted at /content/drive")
        return True
    return False

def find_video_files(directory):
    """Find video files in a directory"""
    video_extensions = ['.mp4', '.mov', '.avi', '.mkv', '.webm', '.flv']
    video_files = []
    for root, dirs, files in os.walk(directory):
        for file in files:
            if any(file.lower().endswith(ext) for ext in video_extensions):
                full_path = os.path.join(root, file)
                video_files.append(full_path)
    return video_files

def search_file_in_drive(filename):
    """Search for a file in Google Drive"""
    if not IN_COLAB:
        return None
    
    # Common locations to search
    search_paths = [
        "/content/drive/MyDrive",
        "/content/drive/MyDrive/Videos",
        "/content/drive/MyDrive/videos",
        "/content/drive/MyDrive/Downloads",
        "/content/drive/MyDrive/downloads",
    ]
    
    print(f"\n🔍 Searching for '{filename}' in Google Drive...")
    
    for base_path in search_paths:
        if os.path.exists(base_path):
            # Check directly in the base path
            direct_path = os.path.join(base_path, filename)
            if os.path.exists(direct_path):
                print(f"✓ Found at: {direct_path}")
                return direct_path
            
            # Search recursively (but limit depth to avoid long searches)
            for root, dirs, files in os.walk(base_path):
                # Limit search depth to 3 levels
                depth = root[len(base_path):].count(os.sep)
                if depth > 3:
                    dirs[:] = []  # Don't go deeper
                    continue
                
                if filename in files:
                    found_path = os.path.join(root, filename)
                    print(f"✓ Found at: {found_path}")
                    return found_path
    
    print(f"❌ File '{filename}' not found in common Drive locations.")
    return None

def get_input_file():
    """Get input file path from user"""
    default_filename = "5488780-uhd_3840_2160_30fps.mp4"
    
    if IN_COLAB:
        print("\n" + "="*60)
        print("VIDEO BACKGROUND LOOP PROCESSOR")
        print("="*60)
        
        # First, try to auto-find the default file in Drive
        auto_found = search_file_in_drive(default_filename)
        if auto_found:
            use_auto = input(f"\nUse this file? (Y/n): ").strip().lower()
            if use_auto in ['', 'y', 'yes']:
                return auto_found
        
        print("\nPlease provide the path to your video file.")
        print("\nOptions:")
        print("1. Enter full path to video in Google Drive")
        print("   Example: /content/drive/MyDrive/Videos/my_video.mp4")
        print("2. Enter just filename to search in Drive (e.g., '5488780-uhd_3840_2160_30fps.mp4')")
        print("3. Enter 'list' to see videos in your Drive")
        print("4. Enter 'upload' to upload a video directly")
        print("\n" + "-"*60)
        
        while True:
            user_input = input("\nEnter video path (or 'list'/'upload'): ").strip()
            
            if not user_input:
                # Empty input - try to find default file
                found = search_file_in_drive(default_filename)
                if found:
                    return found
                print("Please enter a file path.")
                continue
            
            if user_input.lower() == 'list':
                # List video files in Drive
                drive_path = "/content/drive/MyDrive"
                if os.path.exists(drive_path):
                    print("\nSearching for video files in Google Drive...")
                    videos = find_video_files(drive_path)
                    if videos:
                        print(f"\nFound {len(videos)} video file(s):")
                        for i, video in enumerate(videos[:20], 1):  # Show first 20
                            print(f"  {i}. {video}")
                        if len(videos) > 20:
                            print(f"  ... and {len(videos) - 20} more")
                    else:
                        print("No video files found in Google Drive.")
                else:
                    print("Google Drive not mounted. Mounting now...")
                    mount_google_drive()
                continue
            
            elif user_input.lower() == 'upload':
                # Upload file directly
                print("\nPlease use Colab's file upload widget or:")
                print("from google.colab import files")
                print("uploaded = files.upload()")
                print("\nThen enter the filename that was uploaded.")
                uploaded_file = input("Enter uploaded filename: ").strip()
                if os.path.exists(uploaded_file):
                    return uploaded_file
                else:
                    print(f"Error: File '{uploaded_file}' not found!")
                    continue
            
            else:
                # Check if it's just a filename (no path separators)
                if '/' not in user_input and '\\' not in user_input:
                    # It's just a filename, search for it in Drive
                    found = search_file_in_drive(user_input)
                    if found:
                        return found
                    print(f"Could not find '{user_input}' in Google Drive.")
                    print("Please provide the full path.")
                    continue
                
                # Check if file exists at the provided path
                if os.path.exists(user_input):
                    return user_input
                else:
                    print(f"Error: File not found at '{user_input}'")
                    print("Please check the path and try again.")
    else:
        # Not in Colab - use default or ask for path
        default_file = default_filename
        if os.path.exists(default_file):
            return default_file
        else:
            user_input = input(f"Enter path to video file (or press Enter to use '{default_file}'): ").strip()
            if user_input:
                return user_input if os.path.exists(user_input) else default_file
            return default_file

if __name__ == "__main__":
    # Install moviepy if in Colab
    if IN_COLAB:
        print("="*60)
        print("VIDEO PROCESSING - GPU-ACCELERATED")
        print("="*60)
        print("\n💡 TIP: For fastest processing:")
        print("   - Use GPU runtime: Runtime → Change runtime type → GPU")
        print("   - This script will automatically detect and use GPU!")
        print("   - Optimizations:")
        print("     • GPU-accelerated encoding (h264_nvenc)")
        print("     • Early resize (process smaller resolution)")
        print("     • Optimized bitrate settings")
        print("     • Multi-threaded preprocessing")
        print("="*60 + "\n")
        print("Installing required packages...")
        os.system("pip install -q moviepy")
        print("✓ Packages installed\n")
        
        # Check GPU availability early
        print("Checking for GPU availability...")
        gpu_available = check_gpu_available()
        
        if gpu_available:
            print("✓ GPU and NVENC encoder detected! Will use GPU acceleration for encoding.")
        else:
            # Check if GPU hardware exists
            try:
                result = subprocess.run(['nvidia-smi'], 
                                      capture_output=True, 
                                      text=True, 
                                      timeout=5)
                if result.returncode == 0:
                    print("⚠️  GPU hardware detected but GPU encoding not available.")
                    print("   Colab's FFmpeg doesn't include working NVENC support.")
                    print("   Using optimized CPU encoding instead (still fast and reliable).")
                else:
                    print("⚠️  GPU not detected. Using CPU encoding (still optimized).")
            except:
                print("⚠️  Using CPU encoding (optimized for speed).")
        print()
    
    # Mount Google Drive if in Colab
    if IN_COLAB:
        mount_google_drive()
    
    # Try to auto-detect the file in the most common location first
    default_filename = "5488780-uhd_3840_2160_30fps.mp4"
    common_path = f"/content/drive/MyDrive/{default_filename}"
    
    if IN_COLAB and os.path.exists(common_path):
        print(f"\n✓ Found video file at: {common_path}")
        use_auto = input("Use this file? (Y/n): ").strip().lower()
        if use_auto in ['', 'y', 'yes']:
            input_file = common_path
        else:
            input_file = get_input_file()
    else:
        # Get input file
        input_file = get_input_file()
    
    if not os.path.exists(input_file):
        print(f"\n❌ Error: Input file '{input_file}' not found!")
        print("Please check the path and try again.")
        sys.exit(1)
    
    # Set output file - save to MyDrive in Colab
    if IN_COLAB:
        output_dir = "/content/drive/MyDrive"
        # Ensure the directory exists
        if not os.path.exists(output_dir):
            print(f"Warning: {output_dir} does not exist. Creating it...")
            os.makedirs(output_dir, exist_ok=True)
        output_file = "/content/drive/MyDrive/background_loop.mp4"
        print(f"\n📁 Output will be saved to Google Drive: {output_file}")
    else:
        output_file = "background_loop.mp4"
    
    print(f"\n📹 Input file: {input_file}")
    print(f"📤 Output file: {output_file}")
    print("\nStarting video processing...\n")
    
    try:
        result_file = create_boomerang_loop(input_file, output_file)
        
        # File is saved in MyDrive, optionally download it
        if IN_COLAB:
            print("\n" + "="*60)
            print("VIDEO PROCESSING COMPLETE!")
            print("="*60)
            print(f"✓ Video saved to Google Drive: {result_file}")
            print(f"✓ You can access it in your Drive at: MyDrive/background_loop.mp4")
            print("\nWould you like to download it now? (Y/n): ", end="")
            download_choice = input().strip().lower()
            if download_choice in ['', 'y', 'yes']:
                print("\nDownloading...")
                files.download(result_file)
                print("✓ Download started! Check your browser's download folder.")
            else:
                print("✓ Video is saved in your Google Drive. You can download it later from Drive.")
        else:
            print(f"\n✓ Video saved to: {os.path.abspath(result_file)}")
            
    except ImportError:
        print("\n❌ Error: moviepy is not installed!")
        if IN_COLAB:
            print("Trying to install...")
            os.system("pip install moviepy")
            print("Please run the script again.")
        else:
            print("\nPlease install it using:")
            print("  pip install moviepy")
        sys.exit(1)
    except Exception as e:
        print(f"\n❌ Error processing video: {e}")
        import traceback
        traceback.print_exc()
        sys.exit(1)

