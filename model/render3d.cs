using System;
using System.Collections.Generic;
using System.Windows.Media;
using System.Windows.Media.Media3D;
using CubeEngineCS.Models;

namespace CubeEngineCS.Rendering
{
    /// <summary>
    /// Responsible for building and rendering the 3D cube model.
    /// Conceptual 3D renderer (WPF 3D style).
    /// </summary>
    public class Cube3DRenderer
    {
        private readonly Model3DGroup _cubeGroup;
        private readonly Dictionary<int, GeometryModel3D> _cubies;

        public Cube3DRenderer()
        {
            _cubeGroup = new Model3DGroup();
            _cubies = new Dictionary<int, GeometryModel3D>();

            BuildCubeGeometry();
        }

        /// <summary>
        /// Builds the initial 3D geometry of the 2x2 cube.
        /// </summary>
        private void BuildCubeGeometry()
        {
            double offset = 0.55;

            int index = 0;

            for (int x = -1; x <= 1; x += 2)
            {
                for (int y = -1; y <= 1; y += 2)
                {
                    for (int z = -1; z <= 1; z += 2)
                    {
                        GeometryModel3D cubie = CreateCubie();

                        Transform3DGroup transform = new Transform3DGroup();
                        transform.Children.Add(
                            new TranslateTransform3D(x * offset, y * offset, z * offset)
                        );

                        cubie.Transform = transform;

                        _cubeGroup.Children.Add(cubie);
                        _cubies[index++] = cubie;
                    }
                }
            }
        }

        /// <summary>
        /// Creates a single cubie with colored faces.
        /// </summary>
        private GeometryModel3D CreateCubie()
        {
            MeshGeometry3D mesh = CubeMeshFactory.CreateUnitCube();

            Material material = new DiffuseMaterial(
                new SolidColorBrush(Colors.LightGray)
            );

            return new GeometryModel3D(mesh, material);
        }

        /// <summary>
        /// Updates the visual cube based on the logical cube state.
        /// </summary>
        public void UpdateFromState(CubeState state)
        {
            // In a real renderer:
            // - Map stickers to face materials
            // - Update materials/colors accordingly
        }

        public Model3DGroup GetModel()
        {
            return _cubeGroup;
        }
    }
}
