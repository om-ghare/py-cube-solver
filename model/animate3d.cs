using System;
using System.Windows.Media.Media3D;

namespace CubeEngineCS.Animation
{
    /// <summary>
    /// Controls cube face rotations and animation timing.
    /// </summary>
    public class CubeAnimationController
    {
        public bool IsAnimating { get; private set; }

        public CubeAnimationController()
        {
            IsAnimating = false;
        }

        /// <summary>
        /// Rotates a cube face by 90 degrees.
        /// </summary>
        public void RotateFace(
            Model3DGroup cubeModel,
            Vector3D axis,
            double angleDegrees,
            int durationMs)
        {
            IsAnimating = true;

            AxisAngleRotation3D rotation =
                new AxisAngleRotation3D(axis, angleDegrees);

            RotateTransform3D transform =
                new RotateTransform3D(rotation);

            // In a real engine:
            // - Select affected cubies
            // - Apply transform incrementally (animation frames)

            cubeModel.Transform = transform;

            IsAnimating = false;
        }
    }
}
